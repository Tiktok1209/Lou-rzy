import { Router } from 'express'
import { supabase } from '../utils/supabase.js'
import { requireAuth, requireAdmin } from '../middleware/auth.js'
import { validate, schemas } from '../middleware/validate.js'
import { auditLog, AUDIT_ACTIONS } from '../middleware/audit.js'

const router = Router()

// ── GET /api/products ──────────────────────────────────────────
// Public: returns active products only
router.get('/', async (req, res) => {
  const { category, sort, search } = req.query

  let query = supabase
    .from('products')
    .select('id, name, category, price, stock, description, sizes, image_urls, active, created_at')
    .eq('active', true)

  if (category && category !== 'All') query = query.eq('category', category)
  if (search) query = query.ilike('name', `%${search}%`)

  switch (sort) {
    case 'price_asc':  query = query.order('price', { ascending: true }); break
    case 'price_desc': query = query.order('price', { ascending: false }); break
    case 'name':       query = query.order('name',  { ascending: true }); break
    default:           query = query.order('created_at', { ascending: false })
  }

  const { data, error } = await query
  if (error) return res.status(500).json({ error: 'Failed to fetch products.' })
  res.json({ products: data })
})

// ── GET /api/products/:id ──────────────────────────────────────
router.get('/:id', async (req, res) => {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', req.params.id)
    .eq('active', true)
    .single()

  if (error || !data) return res.status(404).json({ error: 'Product not found.' })
  res.json({ product: data })
})

// ── POST /api/products — Admin only ───────────────────────────
router.post('/', requireAuth, requireAdmin, validate(schemas.createProduct), async (req, res) => {
  const { name, category, price, stock, description, sizes, imageUrls } = req.body

  const { data, error } = await supabase
    .from('products')
    .insert({ name, category, price, stock, description, sizes, image_urls: imageUrls, active: true })
    .select()
    .single()

  if (error) return res.status(500).json({ error: 'Failed to create product.' })
  await auditLog(req.user.id, AUDIT_ACTIONS.ADMIN_PRODUCT_CREATE, req, { productId: data.id, name })
  res.status(201).json({ product: data })
})

// ── PATCH /api/products/:id — Admin only ──────────────────────
router.patch('/:id', requireAuth, requireAdmin, async (req, res) => {
  const allowed = ['name', 'category', 'price', 'stock', 'description', 'sizes', 'image_urls', 'active']
  const updates = {}
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key]
  }
  if (req.body.imageUrls !== undefined) updates.image_urls = req.body.imageUrls

  const { data, error } = await supabase
    .from('products')
    .update(updates)
    .eq('id', req.params.id)
    .select()
    .single()

  if (error || !data) return res.status(404).json({ error: 'Product not found.' })
  await auditLog(req.user.id, AUDIT_ACTIONS.ADMIN_PRODUCT_UPDATE, req, { productId: req.params.id })
  res.json({ product: data })
})

// ── DELETE /api/products/:id — Admin only ─────────────────────
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  // Soft delete — set active: false to preserve order history
  const { error } = await supabase
    .from('products')
    .update({ active: false })
    .eq('id', req.params.id)

  if (error) return res.status(500).json({ error: 'Failed to delete product.' })
  await auditLog(req.user.id, AUDIT_ACTIONS.ADMIN_PRODUCT_DELETE, req, { productId: req.params.id })
  res.json({ message: 'Product removed.' })
})

// ── GET /api/products/admin/all — Admin: includes hidden ──────
router.get('/admin/all', requireAuth, requireAdmin, async (req, res) => {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) return res.status(500).json({ error: 'Failed to fetch products.' })
  res.json({ products: data })
})

export default router
