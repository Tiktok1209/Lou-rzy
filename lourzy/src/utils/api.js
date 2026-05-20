// ── Lou'rzy API Client ─────────────────────────────────────────
// All communication with the backend goes through here.

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

// ── Token management ───────────────────────────────────────────
export const token = {
  get:   ()  => sessionStorage.getItem('lourzy_token'),
  set:   (t) => sessionStorage.setItem('lourzy_token', t),
  clear: ()  => sessionStorage.removeItem('lourzy_token'),
}

// ── Core fetch wrapper ─────────────────────────────────────────
async function request(method, path, body, requiresAuth = true) {
  const headers = { 'Content-Type': 'application/json' }
  if (requiresAuth) {
    const t = token.get()
    if (!t) throw new APIError('Not authenticated', 401)
    headers['Authorization'] = `Bearer ${t}`
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({ error: 'Invalid server response' }))
  if (!res.ok) throw new APIError(data.error || 'Request failed', res.status, data.details)
  return data
}

export class APIError extends Error {
  constructor(message, status, details) {
    super(message)
    this.status = status
    this.details = details
  }
}

const get   = (path, auth = true)  => request('GET',    path, null, auth)
const post  = (path, body, auth)   => request('POST',   path, body, auth)
const patch = (path, body)         => request('PATCH',  path, body)
const del   = (path)               => request('DELETE', path)

export const authAPI = {
  register:       (data)           => post('/api/auth/register',        data, false),
  verifyOTP:      (email, code)    => post('/api/auth/verify-otp',      { email, code }, false),
  resendOTP:      (email)          => post('/api/auth/resend-otp',      { email }, false),
  login:          (email, password)=> post('/api/auth/login',           { email, password }, false),
  forgotPassword: (email)          => post('/api/auth/forgot-password', { email }, false),
  me:             ()               => get('/api/auth/me'),
}

export const usersAPI = {
  getProfile:        ()            => get('/api/users/profile'),
  updateProfile:     (data)        => patch('/api/users/profile', data),
  getOrders:         ()            => get('/api/users/orders'),
  updateConsent:     (v)           => patch('/api/users/consent', { consentMarketing: v }),
  submitDataRequest: (type, notes) => post('/api/users/data-requests', { type, notes }),
  exportData:        ()            => get('/api/users/data-export'),
  deleteAccount:     ()            => del('/api/users/account'),
}

export const productsAPI = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v != null && v !== '')
    ).toString()
    return get(`/api/products${qs ? '?' + qs : ''}`, false)
  },
  get:     (id)       => get(`/api/products/${id}`, false),
  listAll: ()         => get('/api/products/admin/all'),
  create:  (data)     => post('/api/products', data),
  update:  (id, data) => patch(`/api/products/${id}`, data),
  remove:  (id)       => del(`/api/products/${id}`),
}

export const ordersAPI = {
  create:       (data)              => post('/api/orders', data),
  get:          (id)                => get(`/api/orders/${id}`),
  listAll:      (params = {})       => {
    const qs = new URLSearchParams(params).toString()
    return get(`/api/orders${qs ? '?' + qs : ''}`)
  },
  updateStatus: (id, status, track) => patch(`/api/orders/${id}/status`, { status, trackingNumber: track }),
}

export const adminAPI = {
  getStats:          ()        => get('/api/admin/stats'),
  getUsers:          (params)  => {
    const qs = new URLSearchParams(params || {}).toString()
    return get(`/api/admin/users${qs ? '?' + qs : ''}`)
  },
  getUser:           (id)      => get(`/api/admin/users/${id}`),
  deleteUser:        (id)      => del(`/api/admin/users/${id}`),
  getDataRequests:   ()        => get('/api/admin/data-requests'),
  updateDataRequest: (id, d)   => patch(`/api/admin/data-requests/${id}`, d),
  getAuditLog:       (params)  => {
    const qs = new URLSearchParams(params || {}).toString()
    return get(`/api/admin/audit-log${qs ? '?' + qs : ''}`)
  },
}
