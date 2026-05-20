import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { LayoutDashboard, Package, Users, ShoppingBag, TrendingUp, Plus, Trash2, Edit, ChevronRight, AlertCircle, Shield, Eye, EyeOff, X } from 'lucide-react'
import { useAuth, useToast } from '../context/AppContext'
import { adminAPI, ordersAPI, productsAPI } from '../utils/api'
import styles from './Admin.module.css'

const STATUS_MAP = { pending:'badge-warning', processing:'badge-accent', shipped:'badge-success', delivered:'badge-success', cancelled:'badge-danger' }
const STATUS_OPTIONS = ['pending','processing','shipped','delivered','cancelled']

// ── Overview ──────────────────────────────────────────────────
function Overview() {
  const [stats,   setStats]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminAPI.getStats()
      .then(({ stats }) => setStats(stats))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div style={{textAlign:'center',padding:'60px'}}><span className="spinner" style={{width:32,height:32}}/></div>
  if (!stats)  return <div style={{color:'var(--muted)'}}>Failed to load stats.</div>

  return (
    <div className={styles.overview}>
      <div className={styles.statsGrid}>
        {[
          { label:'Total revenue',  value:`R ${(stats.totalRevenue/100).toLocaleString()}`, icon:TrendingUp, color:'accent'  },
          { label:'Total orders',   value:stats.totalOrders,   icon:ShoppingBag, color:'blue'   },
          { label:'Customers',      value:stats.totalCustomers,icon:Users,       color:'green'  },
          { label:'Active products',value:stats.activeProducts,icon:Package,     color:'purple' },
        ].map((s,i) => (
          <div key={i} className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles['statIcon_'+s.color]}`}><s.icon size={18}/></div>
            <div className={styles.statValue}>{s.value}</div>
            <div className={styles.statLabel}>{s.label}</div>
          </div>
        ))}
      </div>
      <div className={styles.twoCol}>
        <div className="card">
          <div className={styles.cardHeader}><h3 className={styles.cardTitle}>Recent orders</h3></div>
          <table className="data-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              {stats.recentOrders.length===0 && <tr><td colSpan={4} style={{color:'var(--muted)',textAlign:'center'}}>No orders yet</td></tr>}
              {stats.recentOrders.map(o => (
                <tr key={o.id}>
                  <td className="mono" style={{fontSize:'11px'}}>{o.id}</td>
                  <td style={{fontSize:'12px'}}>{o.users?.first_name} {o.users?.last_name}</td>
                  <td className="mono">R {(o.total/100).toLocaleString()}</td>
                  <td><span className={`badge ${STATUS_MAP[o.status]||'badge-neutral'}`}>{o.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <div className={styles.cardHeader}><h3 className={styles.cardTitle}>Stock alerts</h3></div>
          {stats.lowStock.length===0
            ? <p style={{fontSize:'13px',color:'var(--muted)'}}>All products well stocked.</p>
            : stats.lowStock.map(p => (
              <div key={p.id} className={styles.alertRow}>
                <AlertCircle size={14} style={{color:'var(--warning)',flexShrink:0}}/>
                <span style={{fontSize:'13px',color:'var(--light)',flex:1}}>{p.name}</span>
                <span className="badge badge-warning">{p.stock} left</span>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  )
}

// ── Orders panel ──────────────────────────────────────────────
function OrdersPanel() {
  const [orders,  setOrders]  = useState([])
  const [loading, setLoading] = useState(true)
  const toast = useToast()

  useEffect(() => {
    ordersAPI.listAll()
      .then(({ orders }) => setOrders(orders||[]))
      .catch(()=>{})
      .finally(()=>setLoading(false))
  }, [])

  const updateStatus = async (id, status) => {
    try {
      await ordersAPI.updateStatus(id, status)
      setOrders(prev => prev.map(o => o.id===id ? {...o, status} : o))
      toast(`Order updated to ${status}`, 'success')
    } catch (err) { toast(err.message, 'error') }
  }

  if (loading) return <div style={{textAlign:'center',padding:'60px'}}><span className="spinner" style={{width:32,height:32}}/></div>

  return (
    <div className="card">
      <div className={styles.cardHeader}><h3 className={styles.cardTitle}>All orders</h3><span className={styles.count}>{orders.length}</span></div>
      {orders.length===0
        ? <p style={{fontSize:'13px',color:'var(--muted)',padding:'20px 0'}}>No orders yet.</p>
        : <div style={{overflowX:'auto'}}>
            <table className="data-table">
              <thead><tr><th>Order ID</th><th>Customer</th><th>Items</th><th>Total</th><th>Date</th><th>Status</th></tr></thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id}>
                    <td className="mono" style={{fontSize:'11px'}}>{o.id}</td>
                    <td>
                      <div style={{fontSize:'13px',color:'var(--white)'}}>{o.users?.first_name} {o.users?.last_name}</div>
                      <div style={{fontSize:'11px',color:'var(--muted)'}}>{o.users?.email}</div>
                    </td>
                    <td style={{fontSize:'12px'}}>{o.order_items?.length||0}</td>
                    <td className="mono">R {(o.total/100).toLocaleString()}</td>
                    <td style={{fontSize:'12px'}}>{new Date(o.created_at).toLocaleDateString('en-ZA')}</td>
                    <td>
                      <select value={o.status} onChange={e=>updateStatus(o.id,e.target.value)} style={{width:'auto',padding:'5px 10px',fontSize:'12px'}}>
                        {STATUS_OPTIONS.map(s=><option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
      }
    </div>
  )
}

// ── Products panel ────────────────────────────────────────────
function ProductsPanel() {
  const [products, setProducts] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editId,   setEditId]   = useState(null)
  const toast = useToast()
  const ALL_SIZES = ['XS','S','M','L','XL','XXL']
  const blank = { name:'', category:'Tops', price:'', stock:'', description:'', sizes:ALL_SIZES }
  const [form, setForm] = useState(blank)

  const refresh = () => {
    productsAPI.listAll()
      .then(({ products }) => setProducts(products||[]))
      .catch(()=>{})
      .finally(()=>setLoading(false))
  }
  useEffect(refresh, [])

  const startEdit = (p) => {
    setForm({ name:p.name, category:p.category, price:(p.price/100).toString(), stock:p.stock.toString(), description:p.description||'', sizes:p.sizes })
    setEditId(p.id); setShowForm(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name || !form.price) { toast('Name and price required','error'); return }
    const data = { ...form, price: Math.round(parseFloat(form.price)*100), stock: parseInt(form.stock)||0 }
    try {
      if (editId) { await productsAPI.update(editId, data); toast('Product updated','success') }
      else        { await productsAPI.create(data);          toast('Product added','success')   }
      setShowForm(false); setEditId(null); setForm(blank); refresh()
    } catch (err) { toast(err.message,'error') }
  }

  const toggleSize = (s) => setForm(f => ({ ...f, sizes: f.sizes.includes(s) ? f.sizes.filter(x=>x!==s) : [...f.sizes, s] }))

  const del = async (id) => {
    if (!window.confirm('Remove this product?')) return
    try { await productsAPI.remove(id); refresh(); toast('Product removed','success') }
    catch (err) { toast(err.message,'error') }
  }

  const toggleActive = async (id, active) => {
    try { await productsAPI.update(id, { active: !active }); refresh() }
    catch (err) { toast(err.message,'error') }
  }

  if (loading) return <div style={{textAlign:'center',padding:'60px'}}><span className="spinner" style={{width:32,height:32}}/></div>

  return (
    <div style={{display:'flex',flexDirection:'column',gap:'20px'}}>
      <div className="card">
        <div className={styles.cardHeader}>
          <h3 className={styles.cardTitle}>Products</h3>
          <button className="btn btn-accent" style={{fontSize:'11px',padding:'8px 16px'}} onClick={()=>{setShowForm(!showForm);setEditId(null);setForm(blank)}}>
            <Plus size={14}/> {showForm&&!editId?'Cancel':'Add product'}
          </button>
        </div>
        {showForm && (
          <form onSubmit={handleSubmit} className={styles.productForm}>
            <div className={styles.formRow}>
              <div className={styles.fGroup}><label className={styles.fLabel}>Product name</label><input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. The Utility Tee" required/></div>
              <div className={styles.fGroup}><label className={styles.fLabel}>Category</label>
                <select value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>
                  {['Tops','Bottoms','Co-ords'].map(c=><option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className={styles.formRow}>
              <div className={styles.fGroup}><label className={styles.fLabel}>Price (R)</label><input type="number" step="0.01" value={form.price} onChange={e=>setForm(f=>({...f,price:e.target.value}))} placeholder="420" required/></div>
              <div className={styles.fGroup}><label className={styles.fLabel}>Stock quantity</label><input type="number" value={form.stock} onChange={e=>setForm(f=>({...f,stock:e.target.value}))} placeholder="24"/></div>
            </div>
            <div className={styles.fGroup}><label className={styles.fLabel}>Description</label><textarea value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} rows={3}/></div>
            <div className={styles.fGroup}>
              <label className={styles.fLabel}>Sizes</label>
              <div className={styles.sizeToggle}>
                {ALL_SIZES.map(s=><button type="button" key={s} className={`${styles.sizeChip} ${form.sizes.includes(s)?styles.sizeChipActive:''}`} onClick={()=>toggleSize(s)}>{s}</button>)}
              </div>
            </div>
            <div style={{display:'flex',gap:'10px'}}>
              <button type="submit" className="btn btn-accent">{editId?'Update':'Add product'}</button>
              <button type="button" className="btn btn-ghost" onClick={()=>{setShowForm(false);setEditId(null);setForm(blank)}}>Cancel</button>
            </div>
          </form>
        )}
        <table className="data-table" style={{marginTop:showForm?'24px':0}}>
          <thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {products.map(p=>(
              <tr key={p.id}>
                <td style={{color:'var(--white)',fontWeight:500}}>{p.name}</td>
                <td><span className="badge badge-neutral">{p.category}</span></td>
                <td className="mono">R {(p.price/100).toLocaleString()}</td>
                <td><span className={p.stock<5?'text-danger':p.stock<10?'text-warning':'text-success'} style={{fontFamily:'var(--font-mono)'}}>{p.stock}</span></td>
                <td><span className={`badge ${p.active?'badge-success':'badge-neutral'}`}>{p.active?'Active':'Hidden'}</span></td>
                <td>
                  <div style={{display:'flex',gap:'8px'}}>
                    <button className="btn btn-ghost" style={{padding:'5px 10px'}} onClick={()=>startEdit(p)}><Edit size={13}/></button>
                    <button className="btn btn-ghost" style={{padding:'5px 10px'}} onClick={()=>toggleActive(p.id,p.active)}>{p.active?<EyeOff size={13}/>:<Eye size={13}/>}</button>
                    <button className="btn btn-danger" style={{padding:'5px 10px'}} onClick={()=>del(p.id)}><Trash2 size={13}/></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Customers panel ───────────────────────────────────────────
function CustomersPanel() {
  const [users,   setUsers]   = useState([])
  const [loading, setLoading] = useState(true)
  const toast = useToast()

  useEffect(() => {
    adminAPI.getUsers()
      .then(({ users }) => setUsers((users||[]).filter(u=>u.role!=='admin')))
      .catch(()=>{})
      .finally(()=>setLoading(false))
  }, [])

  const del = async (id) => {
    if (!window.confirm('Delete this customer?')) return
    try {
      await adminAPI.deleteUser(id)
      setUsers(prev=>prev.filter(u=>u.id!==id))
      toast('Customer removed','success')
    } catch (err) { toast(err.message,'error') }
  }

  if (loading) return <div style={{textAlign:'center',padding:'60px'}}><span className="spinner" style={{width:32,height:32}}/></div>

  return (
    <div className="card">
      <div className={styles.cardHeader}><h3 className={styles.cardTitle}>Customers</h3><span className={styles.count}>{users.length}</span></div>
      <div style={{overflowX:'auto'}}>
        <table className="data-table">
          <thead><tr><th>Name</th><th>Email</th><th>Verified</th><th>POPIA</th><th>Joined</th><th>Actions</th></tr></thead>
          <tbody>
            {users.length===0 && <tr><td colSpan={6} style={{color:'var(--muted)',textAlign:'center'}}>No customers yet</td></tr>}
            {users.map(u=>(
              <tr key={u.id}>
                <td style={{color:'var(--white)'}}>{u.first_name} {u.last_name}</td>
                <td style={{fontSize:'12px'}}>{u.email}</td>
                <td>{u.verified?<span className="badge badge-success">Yes</span>:<span className="badge badge-danger">No</span>}</td>
                <td>{u.consent_popia?<span className="badge badge-success">Consent</span>:<span className="badge badge-danger">No consent</span>}</td>
                <td style={{fontSize:'12px'}}>{new Date(u.created_at).toLocaleDateString('en-ZA')}</td>
                <td><button className="btn btn-danger" style={{padding:'5px 10px'}} onClick={()=>del(u.id)}><Trash2 size={13}/></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const TABS = [
  { key:'overview',  label:'Overview',  icon:LayoutDashboard },
  { key:'orders',    label:'Orders',    icon:ShoppingBag     },
  { key:'products',  label:'Products',  icon:Package         },
  { key:'customers', label:'Customers', icon:Users           },
]

export default function Admin() {
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => { if (!user || !isAdmin) navigate('/login') }, [user, isAdmin])
  if (!user || !isAdmin) return null

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <div className={styles.sidebar}>
          <div className={styles.sidebarHeader}>
            <div className={styles.sidebarLogo}>LOU'RZY</div>
            <div className={styles.sidebarSub}>Admin portal</div>
          </div>
          <nav className={styles.nav}>
            {TABS.map(t=>(
              <button key={t.key} className={`${styles.navItem} ${activeTab===t.key?styles.navActive:''}`} onClick={()=>setActiveTab(t.key)}>
                <t.icon size={16}/>{t.label}<ChevronRight size={13} className={styles.navArrow}/>
              </button>
            ))}
          </nav>
          <div className={styles.sidebarFooter}><Shield size={13} style={{color:'var(--accent)'}}/><span>POPIA compliant</span></div>
        </div>
        <div className={styles.content}>
          <div className={styles.contentHeader}>
            <h1 className={styles.contentTitle}>{TABS.find(t=>t.key===activeTab)?.label}</h1>
            <div className={styles.adminBadge}><Shield size={12}/> Admin: {user.firstName||user.first_name}</div>
          </div>
          {activeTab==='overview'  && <Overview/>}
          {activeTab==='orders'    && <OrdersPanel/>}
          {activeTab==='products'  && <ProductsPanel/>}
          {activeTab==='customers' && <CustomersPanel/>}
        </div>
      </div>
    </div>
  )
}
