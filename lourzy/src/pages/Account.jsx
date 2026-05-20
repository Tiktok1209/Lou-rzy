import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Package, User, Lock, Shield, LogOut, ChevronRight, Check, X, Download } from 'lucide-react'
import { useAuth, useToast } from '../context/AppContext'
import { usersAPI } from '../utils/api'
import styles from './Account.module.css'

const STATUS_BADGES = {
  pending:'badge-warning', processing:'badge-accent',
  shipped:'badge-success', delivered:'badge-success', cancelled:'badge-danger',
}

function Orders() {
  const [orders,  setOrders]  = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    usersAPI.getOrders()
      .then(({ orders }) => setOrders(orders || []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div style={{textAlign:'center',padding:'40px'}}><span className="spinner" /></div>

  if (orders.length === 0) return (
    <div className={styles.empty}>
      <Package size={40} style={{color:'var(--border2)',strokeWidth:1}} />
      <p>No orders yet.</p>
      <Link to="/shop" className="btn btn-accent" style={{marginTop:'12px'}}>Start shopping</Link>
    </div>
  )

  return (
    <div className={styles.orderList}>
      {orders.map(o => (
        <div key={o.id} className={styles.orderCard}>
          <div className={styles.orderHeader}>
            <div>
              <div className={styles.orderId}>{o.id}</div>
              <div className={styles.orderDate}>{new Date(o.created_at).toLocaleDateString('en-ZA', {day:'numeric',month:'short',year:'numeric'})}</div>
            </div>
            <div className={styles.orderRight}>
              <span className={`badge ${STATUS_BADGES[o.status]||'badge-neutral'}`}>{o.status}</span>
              <div className={styles.orderTotal}>R {(o.total/100).toLocaleString()}</div>
            </div>
          </div>
          <div className={styles.orderItems}>
            {(o.order_items||[]).map((item,i) => (
              <div key={i} className={styles.orderItem}>
                <span>{item.name}</span>
                <span className={styles.orderItemMeta}>Size {item.size} · Qty {item.qty} · R {(item.price/100).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function Profile({ user, toast, refreshUser }) {
  const [form,   setForm]   = useState({ firstName: user.first_name||user.firstName||'', lastName: user.last_name||user.lastName||'', phone: user.phone||'' })
  const [saving, setSaving] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await usersAPI.updateProfile(form)
      await refreshUser()
      toast('Profile updated', 'success')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className={styles.profileForm}>
      <div className={styles.row}>
        <div className={styles.formGroup}>
          <label className={styles.label}>First name</label>
          <input value={form.firstName} onChange={e => setForm(f=>({...f,firstName:e.target.value}))} />
        </div>
        <div className={styles.formGroup}>
          <label className={styles.label}>Last name</label>
          <input value={form.lastName} onChange={e => setForm(f=>({...f,lastName:e.target.value}))} />
        </div>
      </div>
      <div className={styles.formGroup}>
        <label className={styles.label}>Email</label>
        <input value={user.email} disabled style={{opacity:0.5}} />
        <span className="form-hint">Email cannot be changed. Contact support.</span>
      </div>
      <div className={styles.formGroup}>
        <label className={styles.label}>Phone number</label>
        <input value={form.phone} onChange={e => setForm(f=>({...f,phone:e.target.value}))} placeholder="+27 83 123 4567" />
      </div>
      <button type="submit" className="btn btn-accent" disabled={saving}>
        {saving ? <span className="spinner"/> : 'Save changes'}
      </button>
    </form>
  )
}

function Privacy({ user, toast, logout, navigate }) {
  const [submitting, setSubmitting] = useState(null)

  const handleRequest = async (type) => {
    setSubmitting(type)
    try {
      await usersAPI.submitDataRequest(type)
      toast(`${type} request submitted. We'll respond within 30 days per POPIA.`, 'success')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSubmitting(null)
    }
  }

  const handleExport = async () => {
    try {
      const data = await usersAPI.exportData()
      const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'})
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href = url; a.download = 'lourzy-my-data.json'; a.click()
      URL.revokeObjectURL(url)
      toast('Data exported', 'success')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Permanently delete your account and all your data? This cannot be undone.')) return
    try {
      await usersAPI.deleteAccount()
      logout()
      navigate('/')
      toast('Account deleted.', 'info')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <div className={styles.privacy}>
      <div className="card" style={{marginBottom:'16px'}}>
        <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'16px'}}>
          <Shield size={18} style={{color:'var(--accent)'}} />
          <h3 style={{fontSize:'16px',color:'var(--white)'}}>Your POPIA rights</h3>
        </div>
        <p style={{fontSize:'13px',color:'var(--muted)',lineHeight:1.7,marginBottom:'20px'}}>
          Under POPIA you have the right to access, correct, and delete your personal data at any time.
        </p>
        <div style={{display:'flex',flexWrap:'wrap',gap:'10px'}}>
          <button className="btn btn-ghost" onClick={() => handleRequest('access')} disabled={submitting==='access'}>
            {submitting==='access'?<span className="spinner"/>:'Request my data'}
          </button>
          <button className="btn btn-ghost" onClick={() => handleRequest('correction')} disabled={submitting==='correction'}>
            {submitting==='correction'?<span className="spinner"/>:'Request correction'}
          </button>
          <button className="btn btn-ghost" onClick={() => handleRequest('restriction')} disabled={submitting==='restriction'}>
            {submitting==='restriction'?<span className="spinner"/>:'Restrict processing'}
          </button>
          <button className="btn btn-ghost" onClick={handleExport} style={{display:'flex',alignItems:'center',gap:'6px'}}>
            <Download size={13}/> Download my data
          </button>
        </div>
      </div>
      <div className="card">
        <h3 style={{fontSize:'16px',color:'var(--danger)',marginBottom:'12px'}}>Danger zone</h3>
        <p style={{fontSize:'13px',color:'var(--muted)',marginBottom:'16px'}}>Permanently delete your account and all your data. This cannot be undone.</p>
        <button className="btn btn-danger" onClick={handleDelete}>Delete my account</button>
      </div>
    </div>
  )
}

const TABS = [
  { key:'orders',  label:'My orders',     icon: Package },
  { key:'profile', label:'Profile',        icon: User    },
  { key:'privacy', label:'Privacy & data', icon: Shield  },
]

export default function Account() {
  const { user, logout, refreshUser } = useAuth()
  const toast    = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [activeTab, setActiveTab] = useState(location.pathname.includes('profile') ? 'profile' : 'orders')

  if (!user) { navigate('/login'); return null }

  const handleLogout = () => { logout(); navigate('/') }
  const displayName  = `${user.first_name||user.firstName||''} ${user.last_name||user.lastName||''}`.trim()
  const initials     = ((user.first_name||user.firstName||'?')[0] + (user.last_name||user.lastName||'?')[0]).toUpperCase()

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <div className={styles.sidebar}>
          <div className={styles.userInfo}>
            <div className={styles.avatar}>{initials}</div>
            <div className={styles.userName}>{displayName}</div>
            <div className={styles.userEmail}>{user.email}</div>
          </div>
          <nav className={styles.nav}>
            {TABS.map(t => (
              <button key={t.key} className={`${styles.navItem} ${activeTab===t.key?styles.navActive:''}`} onClick={() => setActiveTab(t.key)}>
                <t.icon size={16}/>{t.label}<ChevronRight size={14} className={styles.navArrow}/>
              </button>
            ))}
            <div className={styles.navDivider}/>
            <button className={`${styles.navItem} ${styles.navDanger}`} onClick={handleLogout}>
              <LogOut size={16}/> Sign out
            </button>
          </nav>
        </div>
        <div className={styles.content}>
          <div className={styles.contentTitle}>{TABS.find(t=>t.key===activeTab)?.label}</div>
          {activeTab==='orders'  && <Orders/>}
          {activeTab==='profile' && <Profile user={user} toast={toast} refreshUser={refreshUser}/>}
          {activeTab==='privacy' && <Privacy user={user} toast={toast} logout={logout} navigate={navigate}/>}
        </div>
      </div>
    </div>
  )
}
