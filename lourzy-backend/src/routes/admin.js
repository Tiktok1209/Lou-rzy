import { Router } from 'express'
import { supabase } from '../utils/supabase.js'
import { requireAuth, requireAdmin } from '../middleware/auth.js'
import { auditLog, AUDIT_ACTIONS } from '../middleware/audit.js'

const router = Router()

// All admin routes require auth + admin role
router.use(requireAuth, requireAdmin)

// ── GET /api/admin/stats ───────────────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const [
      { data: revenue },
      { count: totalOrders },
      { count: totalCustomers },
      { count: activeProducts },
      { data: recentOrders },
      { data: lowStock },
      { data: ordersByStatus },
    ] = await Promise.all([
      // Total revenue (non-cancelled orders)
      supabase.from('orders')
        .select('total')
        .not('status', 'in', '("cancelled","refunded")'),

      // Total orders
      supabase.from('orders').select('*', { count: 'exact', head: true }),

      // Total customers
      supabase.from('users').select('*', { count: 'exact', head: true }).eq('role', 'customer'),

      // Active products
      supabase.from('products').select('*', { count: 'exact', head: true }).eq('active', true),

      // Recent 5 orders
      supabase.from('orders')
        .select('id, status, total, created_at, users(first_name, last_name, email)')
        .order('created_at', { ascending: false })
        .limit(5),

      // Low stock products
      supabase.from('products')
        .select('id, name, stock, category')
        .lt('stock', 5)
        .eq('active', true)
        .order('stock', { ascending: true }),

      // Orders grouped by status
      supabase.from('orders').select('status'),
    ])

    const totalRevenue = (revenue || []).reduce((s, o) => s + (o.total || 0), 0)

    const statusBreakdown = {}
    for (const o of (ordersByStatus || [])) {
      statusBreakdown[o.status] = (statusBreakdown[o.status] || 0) + 1
    }

    res.json({
      stats: {
        totalRevenue,
        totalOrders,
        totalCustomers,
        activeProducts,
        statusBreakdown,
        recentOrders: recentOrders || [],
        lowStock: lowStock || [],
      },
    })
  } catch (err) {
    console.error('[Admin stats]', err.message)
    res.status(500).json({ error: 'Failed to fetch stats.' })
  }
})

// ── GET /api/admin/users ───────────────────────────────────────
router.get('/users', async (req, res) => {
  const { search, verified, limit = 50, offset = 0 } = req.query

  let query = supabase
    .from('users')
    .select('id, first_name, last_name, email, phone, role, verified, consent_popia, consent_marketing, created_at, last_login', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(Number(offset), Number(offset) + Number(limit) - 1)

  if (search) {
    query = query.or(`email.ilike.%${search}%,first_name.ilike.%${search}%,last_name.ilike.%${search}%`)
  }
  if (verified !== undefined) query = query.eq('verified', verified === 'true')

  const { data, error, count } = await query
  if (error) return res.status(500).json({ error: 'Failed to fetch users.' })

  await auditLog(req.user.id, AUDIT_ACTIONS.ADMIN_USER_VIEW, req)
  res.json({ users: data, total: count })
})

// ── GET /api/admin/users/:id ───────────────────────────────────
router.get('/users/:id', async (req, res) => {
  const { data: user, error } = await supabase
    .from('users')
    .select('id, first_name, last_name, email, phone, role, verified, consent_popia, consent_marketing, consent_date, created_at, last_login, login_attempts')
    .eq('id', req.params.id)
    .single()

  if (error || !user) return res.status(404).json({ error: 'User not found.' })

  const { data: orders } = await supabase
    .from('orders')
    .select('id, status, total, created_at')
    .eq('user_id', req.params.id)
    .order('created_at', { ascending: false })

  res.json({ user, orders: orders || [] })
})

// ── DELETE /api/admin/users/:id ────────────────────────────────
router.delete('/users/:id', async (req, res) => {
  const targetId = req.params.id

  // Prevent deleting own account
  if (targetId === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete your own admin account.' })
  }

  // Anonymise rather than hard-delete (preserves order history)
  const { error } = await supabase.from('users').update({
    first_name:        '[deleted]',
    last_name:         '[deleted]',
    email:             `deleted_${targetId}@lourzy.internal`,
    phone:             null,
    password_hash:     '[deleted]',
    verified:          false,
    consent_popia:     false,
    consent_marketing: false,
  }).eq('id', targetId)

  if (error) return res.status(500).json({ error: 'Failed to delete user.' })

  await auditLog(req.user.id, AUDIT_ACTIONS.ADMIN_USER_DELETE, req, { targetUserId: targetId })
  res.json({ message: 'User anonymised and removed.' })
})

// ── GET /api/admin/data-requests ──────────────────────────────
router.get('/data-requests', async (req, res) => {
  const { data, error } = await supabase
    .from('data_requests')
    .select('*, users(first_name, last_name, email)')
    .order('created_at', { ascending: false })

  if (error) return res.status(500).json({ error: 'Failed to fetch data requests.' })
  res.json({ requests: data })
})

// ── PATCH /api/admin/data-requests/:id ────────────────────────
router.patch('/data-requests/:id', async (req, res) => {
  const { status, notes } = req.body
  const validStatuses = ['pending', 'processing', 'completed', 'rejected']
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' })
  }

  const updates = { status }
  if (notes) updates.notes = notes
  if (status === 'completed' || status === 'rejected') {
    updates.resolved_at = new Date().toISOString()
  }

  const { data, error } = await supabase
    .from('data_requests')
    .update(updates)
    .eq('id', req.params.id)
    .select()
    .single()

  if (error || !data) return res.status(404).json({ error: 'Request not found.' })
  res.json({ request: data })
})

// ── GET /api/admin/audit-log ───────────────────────────────────
router.get('/audit-log', async (req, res) => {
  const { userId, action, limit = 100, offset = 0 } = req.query

  let query = supabase
    .from('audit_log')
    .select('*, users(first_name, last_name, email)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(Number(offset), Number(offset) + Number(limit) - 1)

  if (userId) query = query.eq('user_id', userId)
  if (action) query = query.ilike('action', `%${action}%`)

  const { data, error, count } = await query
  if (error) return res.status(500).json({ error: 'Failed to fetch audit log.' })
  res.json({ logs: data, total: count })
})

export default router
