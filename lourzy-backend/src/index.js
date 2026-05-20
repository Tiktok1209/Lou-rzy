import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'

import authRoutes    from './routes/auth.js'
import userRoutes    from './routes/users.js'
import productRoutes from './routes/products.js'
import orderRoutes   from './routes/orders.js'
import adminRoutes   from './routes/admin.js'
import { verifyEmailConnection } from './services/email.js'

const app  = express()
const PORT = process.env.PORT || 3001

// ── Security headers ───────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}))

// ── CORS ───────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))

// ── Body parsing ───────────────────────────────────────────────
// Raw body needed for PayFast ITN signature verification
app.use('/api/orders/payments/notify', express.raw({ type: '*/*' }))
app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended: true, limit: '2mb' }))

// ── Trust proxy (for Railway/Render/Heroku) ────────────────────
app.set('trust proxy', 1)

// ── Global rate limiting ───────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 min
  max:      parseInt(process.env.RATE_LIMIT_MAX || '100'),
  standardHeaders: true,
  legacyHeaders:   false,
  message: { error: 'Too many requests. Please try again later.' },
})
app.use('/api/', globalLimiter)

// ── Strict rate limits for auth endpoints ─────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 10,
  message: { error: 'Too many auth attempts. Please try again in 15 minutes.' },
})
app.use('/api/auth/login',        authLimiter)
app.use('/api/auth/register',     authLimiter)
app.use('/api/auth/verify-otp',   authLimiter)
app.use('/api/auth/resend-otp',   authLimiter)
app.use('/api/auth/forgot-password', authLimiter)

// ── Routes ─────────────────────────────────────────────────────
app.use('/api/auth',     authRoutes)
app.use('/api/users',    userRoutes)
app.use('/api/products', productRoutes)
app.use('/api/orders',   orderRoutes)
app.use('/api/admin',    adminRoutes)

// ── Health check ───────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status:    'ok',
    service:   "Lou'rzy API",
    version:   '1.0.0',
    timestamp: new Date().toISOString(),
    env:       process.env.NODE_ENV || 'development',
  })
})

// ── 404 handler ────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` })
})

// ── Global error handler ───────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Unhandled error]', err)
  res.status(500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'An unexpected error occurred.'
      : err.message,
  })
})

// ── Start ──────────────────────────────────────────────────────
app.listen(PORT, async () => {
  console.log(`\n╔═══════════════════════════════════╗`)
  console.log(`║   LOU'RZY API — Port ${PORT}          ║`)
  console.log(`╚═══════════════════════════════════╝`)
  console.log(`  Mode:     ${process.env.NODE_ENV || 'development'}`)
  console.log(`  Frontend: ${process.env.FRONTEND_URL || 'http://localhost:5173'}`)
  console.log(`  Supabase: ${process.env.SUPABASE_URL ? '✓ configured' : '✗ missing SUPABASE_URL'}`)
  await verifyEmailConnection()
  console.log()
})

export default app
