import { Router } from 'express'
import { supabase } from '../utils/supabase.js'
import { requireAuth } from '../middleware/auth.js'
import { validate, schemas } from '../middleware/validate.js'
import { auditLog, AUDIT_ACTIONS } from '../middleware/audit.js'
import { sendDataRequestConfirmation } from '../services/email.js'

const router = Router()

// All user routes require authentication
router.use(requireAuth)

// ── GET /api/users/profile ─────────────────────────────────────
router.get('/profile', async (req, res) => {
  const { data: user, error } = await supabase
    .from('users')
    .select('id, first_name, last_name, email, phone, role, consent_popia, consent_marketing, consent_date, created_at, last_login')
    .eq('id', req.user.id)
    .single()

  if (error) return res.status(500).json({ error: 'Failed to fetch profile.' })
  res.json({ user })
})

// ── PATCH /api/users/profile ───────────────────────────────────
router.patch('/profile', validate(schemas.updateProfile), async (req, res) => {
  const { firstName, lastName, phone, address } = req.body

  const updates = {}
  if (firstName)  updates.first_name = firstName
  if (lastName)   updates.last_name  = lastName
  if (phone !== undefined) updates.phone = phone || null
  if (address)    updates.address = address

  const { data, error } = await supabase
    .from('users')
    .update(updates)
    .eq('id', req.user.id)
    .select('id, first_name, last_name, email, phone')
    .single()

  if (error) return res.status(500).json({ error: 'Failed to update profile.' })

  await auditLog(req.user.id, AUDIT_ACTIONS.PROFILE_UPDATE, req, { fields: Object.keys(updates) })
  res.json({ user: data, message: 'Profile updated.' })
})

// ── GET /api/users/orders ──────────────────────────────────────
router.get('/orders', async (req, res) => {
  const { data: orders, error } = await supabase
    .from('orders')
    .select(`
      id, status, subtotal, shipping, total, created_at, updated_at,
      order_items ( id, name, size, qty, price )
    `)
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false })

  if (error) return res.status(500).json({ error: 'Failed to fetch orders.' })
  res.json({ orders })
})

// ── POST /api/users/data-requests (POPIA rights) ──────────────
router.post('/data-requests', validate(schemas.dataRequest), async (req, res) => {
  const { type, notes } = req.body

  const { data: request, error } = await supabase
    .from('data_requests')
    .insert({
      user_id: req.user.id,
      type,
      notes:  notes || null,
      status: 'pending',
    })
    .select('id, type, status, created_at')
    .single()

  if (error) return res.status(500).json({ error: 'Failed to submit request.' })

  // Get user's email for confirmation
  const { data: user } = await supabase
    .from('users')
    .select('email, first_name')
    .eq('id', req.user.id)
    .single()

  await sendDataRequestConfirmation(user.email, user.first_name, type)
  await auditLog(req.user.id, AUDIT_ACTIONS.DATA_REQUEST, req, { type })

  res.status(201).json({
    request,
    message: `Your ${type} request has been submitted. We will respond within 30 days as required by POPIA.`,
  })
})

// ── GET /api/users/data-export (POPIA: access your data) ──────
router.get('/data-export', async (req, res) => {
  const userId = req.user.id

  const [
    { data: user },
    { data: orders },
    { data: auditLogs },
    { data: dataRequests },
  ] = await Promise.all([
    supabase.from('users').select('id, first_name, last_name, email, phone, consent_popia, consent_marketing, consent_date, created_at, last_login').eq('id', userId).single(),
    supabase.from('orders').select('*, order_items(*)').eq('user_id', userId),
    supabase.from('audit_log').select('action, ip_address, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(100),
    supabase.from('data_requests').select('*').eq('user_id', userId),
  ])

  await auditLog(userId, AUDIT_ACTIONS.DATA_EXPORT, req)

  res.json({
    exported_at: new Date().toISOString(),
    popia_notice: 'This is a complete export of your personal data held by Lou\'rzy, provided under your rights in terms of the Protection of Personal Information Act 4 of 2013.',
    personal_information: user,
    orders,
    activity_log: auditLogs,
    data_requests: dataRequests,
  })
})

// ── DELETE /api/users/account ──────────────────────────────────
router.delete('/account', async (req, res) => {
  const userId = req.user.id

  // Check for pending orders first
  const { data: pendingOrders } = await supabase
    .from('orders')
    .select('id')
    .eq('user_id', userId)
    .in('status', ['pending', 'processing'])

  if (pendingOrders?.length > 0) {
    return res.status(400).json({
      error: 'Cannot delete account with active orders. Please wait for all orders to be delivered or contact support.',
    })
  }

  await auditLog(userId, AUDIT_ACTIONS.PROFILE_DELETE, req)

  // Anonymise rather than hard-delete (preserve order integrity)
  await supabase.from('users').update({
    first_name:        '[deleted]',
    last_name:         '[deleted]',
    email:             `deleted_${userId}@lourzy.internal`,
    phone:             null,
    password_hash:     '[deleted]',
    verified:          false,
    consent_popia:     false,
    consent_marketing: false,
  }).eq('id', userId)

  res.json({ message: 'Your account has been deleted and your personal data anonymised.' })
})

// ── PATCH /api/users/consent ───────────────────────────────────
router.patch('/consent', async (req, res) => {
  const { consentMarketing } = req.body
  if (typeof consentMarketing !== 'boolean') {
    return res.status(400).json({ error: 'consentMarketing must be a boolean.' })
  }

  await supabase.from('users').update({
    consent_marketing: consentMarketing,
  }).eq('id', req.user.id)

  await auditLog(req.user.id, AUDIT_ACTIONS.CONSENT_UPDATE, req, { consentMarketing })
  res.json({ message: `Marketing consent ${consentMarketing ? 'granted' : 'withdrawn'}.` })
})

export default router
