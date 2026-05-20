import { Router } from 'express'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import { supabase } from '../utils/supabase.js'
import { signToken, requireAuth } from '../middleware/auth.js'
import { validate, schemas } from '../middleware/validate.js'
import { auditLog, AUDIT_ACTIONS } from '../middleware/audit.js'
import { sendOTPEmail, sendPasswordResetEmail } from '../services/email.js'
import 'dotenv/config'

const router = Router()
const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '12')
const OTP_EXPIRY    = parseInt(process.env.OTP_EXPIRY_MINUTES || '10')
const MAX_ATTEMPTS  = parseInt(process.env.MAX_LOGIN_ATTEMPTS || '5')

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

// ── POST /api/auth/register ────────────────────────────────────
router.post('/register', validate(schemas.register), async (req, res) => {
  const { firstName, lastName, email, phone, password, consentPOPIA, consentMarketing, otpMethod } = req.body

  try {
    // Check existing email
    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single()

    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' })
    }

    // Hash password with bcrypt (cost factor from env)
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)

    // Generate OTP
    const otp = generateOTP()
    const otpExpiry = new Date(Date.now() + OTP_EXPIRY * 60 * 1000).toISOString()

    // Create user
    const { data: user, error } = await supabase
      .from('users')
      .insert({
        first_name:        firstName,
        last_name:         lastName,
        email,
        phone:             phone || null,
        password_hash:     passwordHash,
        role:              'customer',
        verified:          false,
        otp_code:          otp,
        otp_expiry:        otpExpiry,
        otp_attempts:      0,
        consent_popia:     consentPOPIA,
        consent_marketing: consentMarketing,
        consent_date:      new Date().toISOString(),
      })
      .select('id, first_name, email')
      .single()

    if (error) throw error

    // Send OTP (email or SMS)
    if (otpMethod === 'sms' && phone) {
      // Twilio SMS — uncomment when Twilio is configured:
      // await sendOTPSMS(phone, otp)
      // For now fall through to email
    }
    await sendOTPEmail(email, firstName, otp)

    await auditLog(user.id, AUDIT_ACTIONS.USER_REGISTER, req, { email, otpMethod })

    res.status(201).json({
      message: `Verification code sent to ${email}. Check your inbox.`,
      email,
    })
  } catch (err) {
    console.error('[Register]', err.message)
    res.status(500).json({ error: 'Registration failed. Please try again.' })
  }
})

// ── POST /api/auth/verify-otp ─────────────────────────────────
router.post('/verify-otp', validate(schemas.verifyOTP), async (req, res) => {
  const { email, code } = req.body

  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('id, first_name, last_name, email, role, otp_code, otp_expiry, otp_attempts, verified')
      .eq('email', email)
      .single()

    if (error || !user) {
      return res.status(404).json({ error: 'No account found with this email.' })
    }
    if (user.verified) {
      return res.status(400).json({ error: 'Account is already verified.' })
    }
    if (user.otp_attempts >= 5) {
      return res.status(429).json({ error: 'Too many attempts. Please request a new code.' })
    }
    if (!user.otp_code || user.otp_code !== code) {
      // Increment attempt counter
      await supabase.from('users').update({ otp_attempts: (user.otp_attempts || 0) + 1 }).eq('id', user.id)
      await auditLog(user.id, AUDIT_ACTIONS.USER_OTP_FAILED, req)
      return res.status(400).json({ error: 'Invalid code. Please try again.' })
    }
    if (new Date(user.otp_expiry) < new Date()) {
      return res.status(400).json({ error: 'Code expired. Request a new one.' })
    }

    // Mark verified, clear OTP
    await supabase.from('users').update({
      verified:     true,
      otp_code:     null,
      otp_expiry:   null,
      otp_attempts: 0,
    }).eq('id', user.id)

    await auditLog(user.id, AUDIT_ACTIONS.USER_VERIFY_OTP, req)

    // Issue token immediately after verification
    const token = signToken(user.id, user.role)

    res.json({
      message: 'Account verified successfully.',
      token,
      user: {
        id:        user.id,
        firstName: user.first_name,
        lastName:  user.last_name,
        email:     user.email,
        role:      user.role,
      },
    })
  } catch (err) {
    console.error('[Verify OTP]', err.message)
    res.status(500).json({ error: 'Verification failed. Please try again.' })
  }
})

// ── POST /api/auth/resend-otp ─────────────────────────────────
router.post('/resend-otp', validate(schemas.resendOTP), async (req, res) => {
  const { email } = req.body

  try {
    const { data: user } = await supabase
      .from('users')
      .select('id, first_name, verified')
      .eq('email', email)
      .single()

    if (!user) return res.status(404).json({ error: 'No account found.' })
    if (user.verified) return res.status(400).json({ error: 'Account is already verified.' })

    const otp = generateOTP()
    const otpExpiry = new Date(Date.now() + OTP_EXPIRY * 60 * 1000).toISOString()

    await supabase.from('users').update({
      otp_code:     otp,
      otp_expiry:   otpExpiry,
      otp_attempts: 0,
    }).eq('id', user.id)

    await sendOTPEmail(email, user.first_name, otp)
    await auditLog(user.id, AUDIT_ACTIONS.USER_OTP_RESEND, req)

    res.json({ message: 'New verification code sent.' })
  } catch (err) {
    console.error('[Resend OTP]', err.message)
    res.status(500).json({ error: 'Failed to resend code.' })
  }
})

// ── POST /api/auth/login ───────────────────────────────────────
router.post('/login', validate(schemas.login), async (req, res) => {
  const { email, password } = req.body

  try {
    const { data: user } = await supabase
      .from('users')
      .select('id, first_name, last_name, email, password_hash, role, verified, login_attempts, locked_until')
      .eq('email', email)
      .single()

    if (!user) {
      await auditLog(null, AUDIT_ACTIONS.USER_LOGIN_FAILED, req, { email, reason: 'not_found' })
      return res.status(401).json({ error: 'Invalid email or password.' })
    }

    // Check account lock
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      const minutesLeft = Math.ceil((new Date(user.locked_until) - new Date()) / 60000)
      return res.status(429).json({ error: `Account locked. Try again in ${minutesLeft} minute(s).` })
    }

    // Verify password
    const valid = await bcrypt.compare(password, user.password_hash)
    if (!valid) {
      const attempts = (user.login_attempts || 0) + 1
      const lockedUntil = attempts >= MAX_ATTEMPTS
        ? new Date(Date.now() + 15 * 60 * 1000).toISOString()
        : null

      await supabase.from('users').update({
        login_attempts: attempts,
        locked_until:   lockedUntil,
      }).eq('id', user.id)

      await auditLog(user.id, AUDIT_ACTIONS.USER_LOGIN_FAILED, req, { attempts })

      if (lockedUntil) {
        return res.status(429).json({ error: `Too many failed attempts. Account locked for 15 minutes.` })
      }
      return res.status(401).json({
        error: `Invalid email or password. ${MAX_ATTEMPTS - attempts} attempt(s) remaining.`,
      })
    }

    if (!user.verified) {
      return res.status(403).json({
        error: 'Please verify your email before signing in.',
        needsVerification: true,
        email: user.email,
      })
    }

    // Reset login attempts, update last login
    await supabase.from('users').update({
      login_attempts: 0,
      locked_until:   null,
      last_login:     new Date().toISOString(),
    }).eq('id', user.id)

    await auditLog(user.id, AUDIT_ACTIONS.USER_LOGIN, req)

    const token = signToken(user.id, user.role)

    res.json({
      token,
      user: {
        id:        user.id,
        firstName: user.first_name,
        lastName:  user.last_name,
        email:     user.email,
        role:      user.role,
      },
    })
  } catch (err) {
    console.error('[Login]', err.message)
    res.status(500).json({ error: 'Login failed. Please try again.' })
  }
})

// ── POST /api/auth/forgot-password ────────────────────────────
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body
  if (!email) return res.status(400).json({ error: 'Email is required.' })

  try {
    const { data: user } = await supabase
      .from('users')
      .select('id, first_name, email, verified')
      .eq('email', email.toLowerCase())
      .single()

    // Always return 200 (don't reveal if email exists)
    if (!user || !user.verified) {
      return res.json({ message: 'If this email exists, a reset link has been sent.' })
    }

    const resetToken = crypto.randomBytes(32).toString('hex')
    const resetExpiry = new Date(Date.now() + 60 * 60 * 1000).toISOString()

    await supabase.from('users').update({
      otp_code:   resetToken,
      otp_expiry: resetExpiry,
    }).eq('id', user.id)

    await sendPasswordResetEmail(email, user.first_name, resetToken)
    await auditLog(user.id, AUDIT_ACTIONS.USER_PASSWORD_RESET, req)

    res.json({ message: 'If this email exists, a reset link has been sent.' })
  } catch (err) {
    console.error('[Forgot password]', err.message)
    res.json({ message: 'If this email exists, a reset link has been sent.' })
  }
})

// ── GET /api/auth/me ───────────────────────────────────────────
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user })
})

export default router
