import jwt from 'jsonwebtoken'
import { supabase } from '../utils/supabase.js'
import 'dotenv/config'

// ── Sign a JWT ─────────────────────────────────────────────────
export function signToken(userId, role) {
  return jwt.sign(
    { sub: userId, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  )
}

// ── Verify JWT middleware ──────────────────────────────────────
export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' })
    }

    const token = authHeader.slice(7)
    const payload = jwt.verify(token, process.env.JWT_SECRET)

    // Fetch fresh user from DB (catches deleted/banned accounts)
    const { data: user, error } = await supabase
      .from('users')
      .select('id, first_name, last_name, email, role, verified')
      .eq('id', payload.sub)
      .single()

    if (error || !user) {
      return res.status(401).json({ error: 'User not found' })
    }
    if (!user.verified) {
      return res.status(403).json({ error: 'Account not verified', needsVerification: true })
    }

    req.user = user
    next()
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired. Please sign in again.' })
    }
    return res.status(401).json({ error: 'Invalid token' })
  }
}

// ── Admin-only middleware ──────────────────────────────────────
export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' })
  }
  next()
}

// ── Optional auth (attaches user if token present) ─────────────
export async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7)
      const payload = jwt.verify(token, process.env.JWT_SECRET)
      const { data: user } = await supabase
        .from('users')
        .select('id, first_name, last_name, email, role')
        .eq('id', payload.sub)
        .single()
      req.user = user
    }
  } catch (_) { /* ignore */ }
  next()
}
