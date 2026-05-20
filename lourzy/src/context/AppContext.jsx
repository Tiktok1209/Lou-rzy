import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authAPI, token } from '../utils/api'

const AuthContext  = createContext(null)
const ToastContext = createContext(null)
const CartContext  = createContext(null)

// ── Toast ─────────────────────────────────────────────────────
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const add = useCallback((message, type = 'info') => {
    const id = Date.now()
    setToasts(t => [...t, { id, message, type }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000)
  }, [])
  return (
    <ToastContext.Provider value={add}>
      {children}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast toast-${t.type}`}>{t.message}</div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
export const useToast = () => useContext(ToastContext)

// ── Cart ──────────────────────────────────────────────────────
export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem('lourzy_cart') || '[]') } catch { return [] }
  })
  useEffect(() => { localStorage.setItem('lourzy_cart', JSON.stringify(items)) }, [items])

  const addItem = (product, size, qty = 1) => {
    setItems(prev => {
      const key = `${product.id}_${size}`
      const existing = prev.find(i => i.key === key)
      if (existing) return prev.map(i => i.key === key ? { ...i, qty: i.qty + qty } : i)
      return [...prev, { key, product, size, qty }]
    })
  }
  const removeItem  = (key) => setItems(prev => prev.filter(i => i.key !== key))
  const updateQty   = (key, qty) => {
    if (qty < 1) return removeItem(key)
    setItems(prev => prev.map(i => i.key === key ? { ...i, qty } : i))
  }
  const clearCart   = () => setItems([])
  const total       = items.reduce((s, i) => s + i.product.price * i.qty, 0)
  const count       = items.reduce((s, i) => s + i.qty, 0)

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQty, clearCart, total, count }}>
      {children}
    </CartContext.Provider>
  )
}
export const useCart = () => useContext(CartContext)

// ── Auth ──────────────────────────────────────────────────────
export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)   // checking session on mount

  // Restore session on page load by verifying token with backend
  useEffect(() => {
    const t = token.get()
    if (!t) { setLoading(false); return }
    authAPI.me()
      .then(({ user: u }) => setUser(u))
      .catch(() => token.clear())   // token expired or invalid — clear it
      .finally(() => setLoading(false))
  }, [])

  const login = async (email, password) => {
    const data = await authAPI.login(email, password)   // throws APIError on failure
    token.set(data.token)
    setUser(data.user)
    return data
  }

  const logout = () => {
    token.clear()
    setUser(null)
  }

  const refreshUser = async () => {
    try {
      const { user: u } = await authAPI.me()
      setUser(u)
    } catch (_) { logout() }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser, isAdmin: user?.role === 'admin' }}>
      {children}
    </AuthContext.Provider>
  )
}
export const useAuth = () => useContext(AuthContext)
