import { Router } from 'express'
import { supabase } from '../utils/supabase.js'
import { requireAuth, requireAdmin } from '../middleware/auth.js'
import { validate, schemas } from '../middleware/validate.js'
import { auditLog, AUDIT_ACTIONS } from '../middleware/audit.js'
import { buildPayFastPayload, verifyPayFastNotification, generateOrderId } from '../services/payfast.js'
import { sendOrderConfirmation, sendShippingUpdate } from '../services/email.js'

const router = Router()

// ── POST /api/orders ───────────────────────────────────────────
router.post('/', requireAuth, validate(schemas.createOrder), async (req, res) => {
  const { items, shippingAddress, notes } = req.body
  const userId = req.user.id

  try {
    // Fetch all products and validate stock
    const productIds = [...new Set(items.map(i => i.productId))]
    const { data: products, error: prodError } = await supabase
      .from('products')
      .select('id, name, price, stock, active')
      .in('id', productIds)

    if (prodError) throw prodError

    const productMap = {}
    for (const p of products) productMap[p.id] = p

    // Validate each item
    const orderItems = []
    let subtotal = 0

    for (const item of items) {
      const product = productMap[item.productId]
      if (!product || !product.active) {
        return res.status(400).json({ error: `Product not available: ${item.productId}` })
      }
      if (product.stock < item.qty) {
        return res.status(400).json({
          error: `Insufficient stock for "${product.name}". Only ${product.stock} left.`,
        })
      }
      orderItems.push({
        product_id: product.id,
        name:       product.name,
        size:       item.size,
        qty:        item.qty,
        price:      product.price,
      })
      subtotal += product.price * item.qty
    }

    // Calculate shipping (in cents)
    const shipping = subtotal >= 80000 ? 0 : subtotal >= 40000 ? 8000 : 12000
    const total = subtotal + shipping

    // Create order
    const orderId = generateOrderId()
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        id:               orderId,
        user_id:          userId,
        status:           'pending',
        subtotal,
        shipping,
        total,
        shipping_address: shippingAddress,
        notes:            notes || null,
      })
      .select()
      .single()

    if (orderError) throw orderError

    // Insert order items
    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems.map(i => ({ ...i, order_id: orderId })))

    if (itemsError) throw itemsError

    // Decrement stock for each product
    for (const item of items) {
      await supabase.rpc('decrement_stock', {
        p_id:  item.productId,
        p_qty: item.qty,
      })
    }

    // Get user details for PayFast and email
    const { data: user } = await supabase
      .from('users')
      .select('first_name, last_name, email')
      .eq('id', userId)
      .single()

    // Build PayFast payment payload
    const payment = buildPayFastPayload(
      { ...order, item_count: orderItems.length },
      { ...user, id: userId }
    )

    // Send order confirmation email
    await sendOrderConfirmation(user.email, user.first_name, order, orderItems)
    await auditLog(userId, AUDIT_ACTIONS.ORDER_CREATE, req, { orderId, total })

    res.status(201).json({
      order: {
        id:       orderId,
        status:   'pending',
        subtotal,
        shipping,
        total,
      },
      payment,  // Frontend uses this to redirect to PayFast
    })
  } catch (err) {
    console.error('[Create order]', err.message)
    res.status(500).json({ error: 'Failed to create order. Please try again.' })
  }
})

// ── GET /api/orders/:id ────────────────────────────────────────
router.get('/:id', requireAuth, async (req, res) => {
  const { data: order, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', req.params.id)
    .single()

  if (error || !order) return res.status(404).json({ error: 'Order not found.' })

  // Customers can only see their own orders
  if (req.user.role !== 'admin' && order.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied.' })
  }

  res.json({ order })
})

// ── POST /api/orders/payments/notify — PayFast ITN ────────────
// PayFast POSTs here after payment — no auth header (it's from PayFast)
router.post('/payments/notify', async (req, res) => {
  try {
    const pfData = req.body
    const orderId = pfData.custom_str1
    const userId  = pfData.custom_str2

    const { valid, reason } = verifyPayFastNotification(pfData)
    if (!valid) {
      console.warn('[PayFast ITN] Invalid notification:', reason)
      await auditLog(userId, AUDIT_ACTIONS.PAYMENT_NOTIFY, req, { orderId, valid: false, reason })
      return res.status(400).send('Invalid notification')
    }

    if (pfData.payment_status === 'COMPLETE') {
      await supabase.from('orders').update({
        status:        'processing',
        payfast_token: pfData.pf_payment_id,
        paid_at:       new Date().toISOString(),
      }).eq('id', orderId)

      await auditLog(userId, AUDIT_ACTIONS.PAYMENT_NOTIFY, req, {
        orderId,
        valid: true,
        amount: pfData.amount_gross,
      })
    }

    res.status(200).send('OK')
  } catch (err) {
    console.error('[PayFast ITN]', err.message)
    res.status(500).send('Error')
  }
})

// ── PATCH /api/orders/:id/status — Admin only ─────────────────
router.patch('/:id/status', requireAuth, requireAdmin, validate(schemas.updateOrderStatus), async (req, res) => {
  const { status, trackingNumber } = req.body
  const orderId = req.params.id

  const updates = { status }
  if (trackingNumber) updates.tracking_number = trackingNumber

  const { data: order, error } = await supabase
    .from('orders')
    .update(updates)
    .eq('id', orderId)
    .select('*, users(email, first_name)')
    .single()

  if (error || !order) return res.status(404).json({ error: 'Order not found.' })

  // Send shipping email if status changed to 'shipped'
  if (status === 'shipped' && order.users) {
    await sendShippingUpdate(
      order.users.email,
      order.users.first_name,
      order,
      trackingNumber
    )
  }

  await auditLog(req.user.id, AUDIT_ACTIONS.ORDER_STATUS_UPDATE, req, { orderId, status })
  res.json({ order, message: `Order updated to ${status}.` })
})

// ── GET /api/orders — Admin: all orders ───────────────────────
router.get('/', requireAuth, requireAdmin, async (req, res) => {
  const { status, limit = 50, offset = 0 } = req.query

  let query = supabase
    .from('orders')
    .select('*, order_items(id, name, size, qty, price), users(first_name, last_name, email)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(Number(offset), Number(offset) + Number(limit) - 1)

  if (status) query = query.eq('status', status)

  const { data, error, count } = await query
  if (error) return res.status(500).json({ error: 'Failed to fetch orders.' })
  res.json({ orders: data, total: count })
})

export default router
