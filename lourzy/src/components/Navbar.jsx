import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { ShoppingBag, User, Menu, X, LogOut, LayoutDashboard, Package } from 'lucide-react'
import { useAuth, useCart } from '../context/AppContext'
import styles from './Navbar.module.css'

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth()
  const { count } = useCart()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    setUserMenuOpen(false)
    navigate('/')
  }

  const navLinks = [
    { to: '/shop', label: 'Shop' },
    { to: '/shop?cat=Tops', label: 'Tops' },
    { to: '/shop?cat=Bottoms', label: 'Bottoms' },
    { to: '/shop?cat=Co-ords', label: 'Co-ords' },
    { to: '/about', label: 'About' },
  ]

  return (
    <nav className={styles.nav}>
      <div className={styles.inner}>
        {/* Mobile menu toggle */}
        <button className={styles.hamburger} onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        {/* Links left */}
        <div className={`${styles.links} ${menuOpen ? styles.open : ''}`}>
          {navLinks.map(l => (
            <Link key={l.to} to={l.to} className={`${styles.link} ${location.pathname === l.to.split('?')[0] ? styles.active : ''}`} onClick={() => setMenuOpen(false)}>
              {l.label}
            </Link>
          ))}
        </div>

        {/* Logo center */}
        <Link to="/" className={styles.logo} onClick={() => setMenuOpen(false)}>LOU'RZY</Link>

        {/* Actions right */}
        <div className={styles.actions}>
          <Link to="/cart" className={styles.iconBtn} aria-label="Cart">
            <ShoppingBag size={18} />
            {count > 0 && <span className={styles.badge}>{count}</span>}
          </Link>

          {user ? (
            <div className={styles.userMenu}>
              <button className={styles.iconBtn} onClick={() => setUserMenuOpen(!userMenuOpen)} aria-label="Account">
                <User size={18} />
              </button>
              {userMenuOpen && (
                <div className={styles.dropdown}>
                  <div className={styles.dropdownHeader}>
                    <div className={styles.dropdownName}>{user.firstName} {user.lastName}</div>
                    <div className={styles.dropdownEmail}>{user.email}</div>
                  </div>
                  <div className={styles.dropdownDivider} />
                  {isAdmin && (
                    <Link to="/admin" className={styles.dropdownItem} onClick={() => setUserMenuOpen(false)}>
                      <LayoutDashboard size={14} /> Admin dashboard
                    </Link>
                  )}
                  <Link to="/account" className={styles.dropdownItem} onClick={() => setUserMenuOpen(false)}>
                    <Package size={14} /> My orders
                  </Link>
                  <Link to="/account/profile" className={styles.dropdownItem} onClick={() => setUserMenuOpen(false)}>
                    <User size={14} /> My profile
                  </Link>
                  <div className={styles.dropdownDivider} />
                  <button className={`${styles.dropdownItem} ${styles.dropdownDanger}`} onClick={handleLogout}>
                    <LogOut size={14} /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className={`btn btn-ghost ${styles.signIn}`}>Sign in</Link>
          )}
        </div>
      </div>

      {/* Ticker */}
      <div className={styles.ticker}>
        <div className={styles.tickerInner}>
          {['Free shipping over R800', 'Made in Durban, ZA', 'New drop — SS25', 'Unisex cuts', 'POPIA compliant', 'Made to order — 7–10 days', 'Free shipping over R800', 'Made in Durban, ZA', 'New drop — SS25', 'Unisex cuts', 'POPIA compliant', 'Made to order — 7–10 days'].map((t, i) => (
            <span key={i}>{t}</span>
          ))}
        </div>
      </div>
    </nav>
  )
}
