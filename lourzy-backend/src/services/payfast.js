import crypto from 'crypto'
import 'dotenv/config'

const MERCHANT_ID  = process.env.PAYFAST_MERCHANT_ID
const MERCHANT_KEY = process.env.PAYFAST_MERCHANT_KEY
const PASSPHRASE   = process.env.PAYFAST_PASSPHRASE
const PAYFAST_URL  = process.env.PAYFAST_URL || 'https://sandbox.payfast.co.za/eng/process'

// ── Build a PayFast payment URL ────────────────────────────────
// PayFast works via a form POST or redirect with signed parameters
// Docs: developers.payfast.co.za
export function buildPayFastPayload(order, user) {
  const amountRand = (order.total / 100).toFixed(2)   // convert cents → rand
  const returnUrl  = `${process.env.FRONTEND_URL}/account?order=${order.id}&paid=true`
  const cancelUrl  = `${process.env.FRONTEND_URL}/cart?cancelled=true`
  const notifyUrl  = `${process.env.BACKEND_URL || 'http://localhost:3001'}/api/payments/notify`

  const data = {
    merchant_id:   MERCHANT_ID,
    merchant_key:  MERCHANT_KEY,
    return_url:    returnUrl,
    cancel_url:    cancelUrl,
    notify_url:    notifyUrl,
    name_first:    user.first_name,
    name_last:     user.last_name,
    email_address: user.email,
    m_payment_id:  order.id,
    amount:        amountRand,
    item_name:     `Lou'rzy Order ${order.id}`,
    item_description: `${order.item_count} item(s) from Lou'rzy`,
    custom_str1:   order.id,
    custom_str2:   user.id,
  }

  // Generate signature
  data.signature = generateSignature(data)

  return {
    payfast_url: PAYFAST_URL,
    data,
    // Pre-built form fields for frontend to POST
    form_fields: Object.entries(data).map(([key, value]) => ({ key, value })),
  }
}

// ── Verify PayFast ITN (Instant Transaction Notification) ──────
// PayFast POSTs to your notify_url after payment
export function verifyPayFastNotification(pfData, pfParamString) {
  // 1. Verify source IP (PayFast servers)
  // In production, check against: 197.97.145.144/27, 41.74.179.192/27

  // 2. Verify data integrity
  const expectedSig = generateSignature(pfData, false)
  if (pfData.signature !== expectedSig) {
    return { valid: false, reason: 'Invalid signature' }
  }

  // 3. Verify payment status
  if (pfData.payment_status !== 'COMPLETE') {
    return { valid: false, reason: `Payment status: ${pfData.payment_status}` }
  }

  // 4. Verify merchant ID
  if (pfData.merchant_id !== MERCHANT_ID) {
    return { valid: false, reason: 'Invalid merchant ID' }
  }

  return { valid: true }
}

function generateSignature(data, includePassphrase = true) {
  // Sort keys, build query string
  const keys = Object.keys(data)
    .filter(k => k !== 'signature' && data[k] !== '' && data[k] !== null && data[k] !== undefined)
    .sort()

  let queryString = keys
    .map(k => `${k}=${encodeURIComponent(String(data[k]).trim()).replace(/%20/g, '+')}`)
    .join('&')

  if (includePassphrase && PASSPHRASE) {
    queryString += `&passphrase=${encodeURIComponent(PASSPHRASE.trim())}`
  }

  return crypto.createHash('md5').update(queryString).digest('hex')
}

// ── Generate order ID ──────────────────────────────────────────
export function generateOrderId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let id = 'ORD-'
  for (let i = 0; i < 8; i++) id += chars[Math.floor(Math.random() * chars.length)]
  return id
}
