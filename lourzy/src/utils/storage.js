// Simulated database using localStorage
// In production: replace all these functions with fetch() calls to your backend API
// Backend needs: Node.js + Express + PostgreSQL + bcrypt + nodemailer/twilio

const DB_KEY = 'lourzy_db'

function getDB() {
  try {
    const raw = localStorage.getItem(DB_KEY)
    return raw ? JSON.parse(raw) : { users: [], orders: [], products: initProducts() }
  } catch { return { users: [], orders: [], products: initProducts() } }
}

function saveDB(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db))
}

function initProducts() {
  return [
    { id: 'p1', name: 'The Utility Tee', category: 'Tops', price: 420, stock: 24, sizes: ['XS','S','M','L','XL','XXL'], description: 'Heavyweight 280gsm cotton. Dropped shoulders, raw-edge hem. Unisex cut — model is 5\'10" wearing size M.', image: null, active: true, createdAt: new Date().toISOString() },
    { id: 'p2', name: 'Block Set 001', category: 'Co-ords', price: 980, stock: 12, sizes: ['XS','S','M','L','XL','XXL'], description: 'Matching top and bottom set. Bold colour blocking. Made-to-order in Durban. Allow 7–10 business days.', image: null, active: true, createdAt: new Date().toISOString() },
    { id: 'p3', name: 'Cargo Wide Leg', category: 'Bottoms', price: 650, stock: 18, sizes: ['XS','S','M','L','XL','XXL'], description: 'Relaxed wide-leg cargo pants. Six functional pockets. Unisex fit — size down for a closer fit.', image: null, active: true, createdAt: new Date().toISOString() },
    { id: 'p4', name: 'Oversized Coach Jacket', category: 'Tops', price: 1200, stock: 8, sizes: ['S','M','L','XL'], description: 'Technical nylon shell. Lou\'rzy embroidered branding. Water-resistant finish. Unisex silhouette.', image: null, active: true, createdAt: new Date().toISOString() },
    { id: 'p5', name: 'Boxy Crop Tee', category: 'Tops', price: 380, stock: 30, sizes: ['XS','S','M','L','XL','XXL'], description: 'Cropped boxy silhouette. Ribbed collar. 100% cotton jersey 220gsm. True to size.', image: null, active: true, createdAt: new Date().toISOString() },
    { id: 'p6', name: 'Jogger Set 002', category: 'Co-ords', price: 860, stock: 15, sizes: ['XS','S','M','L','XL'], description: 'French terry co-ord. Elastic waist with drawstring. Welt pockets. Lou\'rzy woven tab detail.', image: null, active: true, createdAt: new Date().toISOString() },
  ]
}

// NOTE: In production, password hashing MUST happen server-side using bcrypt.
// This is a client-side simulation ONLY. Never hash passwords in the browser for real apps.
export function hashPassword(password) {
  let hash = 0
  const salt = 'lourzy_popia_salt_v1'
  const str = password + salt
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  return 'sim_' + Math.abs(hash).toString(16).padStart(16, '0')
}

export function verifyPassword(password, hash) {
  return hashPassword(password) === hash
}

export function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

// Users
export const usersDB = {
  create(userData) {
    const db = getDB()
    if (db.users.find(u => u.email === userData.email)) return { error: 'An account with this email already exists.' }
    const user = {
      id: generateId(),
      firstName: userData.firstName,
      lastName: userData.lastName,
      email: userData.email,
      phone: userData.phone || '',
      password: hashPassword(userData.password),
      role: userData.role || 'customer',
      verified: false,
      otp: null,
      otpExpiry: null,
      consentPOPIA: userData.consentPOPIA || false,
      consentMarketing: userData.consentMarketing || false,
      address: {},
      createdAt: new Date().toISOString(),
      lastLogin: null,
    }
    db.users.push(user)
    saveDB(db)
    return { user }
  },
  findByEmail(email) { return getDB().users.find(u => u.email === email) || null },
  findById(id) { return getDB().users.find(u => u.id === id) || null },
  setOTP(email, otp) {
    const db = getDB()
    const idx = db.users.findIndex(u => u.email === email)
    if (idx === -1) return false
    db.users[idx].otp = otp
    db.users[idx].otpExpiry = new Date(Date.now() + 10 * 60 * 1000).toISOString()
    saveDB(db)
    return true
  },
  verifyOTP(email, otp) {
    const db = getDB()
    const idx = db.users.findIndex(u => u.email === email)
    if (idx === -1) return { error: 'User not found.' }
    const user = db.users[idx]
    if (!user.otp || user.otp !== otp) return { error: 'Invalid code. Please try again.' }
    if (new Date(user.otpExpiry) < new Date()) return { error: 'Code expired. Request a new one.' }
    db.users[idx].verified = true
    db.users[idx].otp = null
    db.users[idx].otpExpiry = null
    saveDB(db)
    return { success: true }
  },
  updateLastLogin(id) {
    const db = getDB()
    const idx = db.users.findIndex(u => u.id === id)
    if (idx !== -1) { db.users[idx].lastLogin = new Date().toISOString(); saveDB(db) }
  },
  getAll() { return getDB().users },
  update(id, updates) {
    const db = getDB()
    const idx = db.users.findIndex(u => u.id === id)
    if (idx === -1) return false
    db.users[idx] = { ...db.users[idx], ...updates }
    saveDB(db)
    return true
  },
  delete(id) {
    const db = getDB()
    db.users = db.users.filter(u => u.id !== id)
    saveDB(db)
  },
  ensureAdmin() {
    const db = getDB()
    if (!db.users.find(u => u.role === 'admin')) {
      const admin = {
        id: 'admin_default',
        firstName: 'Admin',
        lastName: 'Lou\'rzy',
        email: 'admin@lourzy.com',
        phone: '+27831234567',
        password: hashPassword('Admin@2025!'),
        role: 'admin',
        verified: true,
        otp: null, otpExpiry: null,
        consentPOPIA: true, consentMarketing: false,
        address: {},
        createdAt: new Date().toISOString(),
        lastLogin: null,
      }
      db.users.push(admin)
      saveDB(db)
    }
  }
}

// Products
export const productsDB = {
  getAll() { return getDB().products },
  getActive() { return getDB().products.filter(p => p.active) },
  getById(id) { return getDB().products.find(p => p.id === id) || null },
  create(data) {
    const db = getDB()
    const product = { id: generateId(), ...data, createdAt: new Date().toISOString(), active: true }
    db.products.push(product)
    saveDB(db)
    return product
  },
  update(id, updates) {
    const db = getDB()
    const idx = db.products.findIndex(p => p.id === id)
    if (idx === -1) return false
    db.products[idx] = { ...db.products[idx], ...updates }
    saveDB(db)
    return true
  },
  delete(id) {
    const db = getDB()
    db.products = db.products.filter(p => p.id !== id)
    saveDB(db)
  }
}

// Orders
export const ordersDB = {
  create(data) {
    const db = getDB()
    const order = {
      id: 'ORD-' + Math.random().toString(36).slice(2,10).toUpperCase(),
      ...data,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    db.orders.push(order)
    saveDB(db)
    return order
  },
  getAll() { return getDB().orders },
  getByUser(userId) { return getDB().orders.filter(o => o.userId === userId) },
  getById(id) { return getDB().orders.find(o => o.id === id) || null },
  updateStatus(id, status) {
    const db = getDB()
    const idx = db.orders.findIndex(o => o.id === id)
    if (idx === -1) return false
    db.orders[idx].status = status
    db.orders[idx].updatedAt = new Date().toISOString()
    saveDB(db)
    return true
  }
}
