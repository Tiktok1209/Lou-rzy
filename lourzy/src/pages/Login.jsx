import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Mail } from 'lucide-react'
import { useAuth, useToast } from '../context/AppContext'
import styles from './Auth.module.css'

export default function Login() {
  const [form, setForm]       = useState({ email: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors]   = useState({})
  const { login }   = useAuth()
  const toast        = useToast()
  const navigate     = useNavigate()

  const validate = () => {
    const e = {}
    if (!form.email.includes('@')) e.email    = 'Enter a valid email'
    if (!form.password)            e.password = 'Enter your password'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const data = await login(form.email, form.password)
      toast(`Welcome back, ${data.user.firstName || data.user.first_name}!`, 'success')
      navigate(data.user.role === 'admin' ? '/admin' : '/account')
    } catch (err) {
      if (err.status === 403 && err.message?.includes('verify')) {
        toast('Please verify your email first', 'error')
      } else {
        toast(err.message || 'Login failed', 'error')
      }
    } finally {
      setLoading(false)
    }
  }

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h2 className={styles.title}>Welcome back</h2>
        <p className={styles.sub}>Sign in to your Lou'rzy account.</p>
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Email address</label>
            <div className={styles.inputIcon}>
              <Mail size={15} className={styles.icon} />
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="you@email.com" style={{paddingLeft:'40px'}} />
            </div>
            {errors.email && <span className={styles.error}>{errors.email}</span>}
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label}>Password</label>
            <div className={styles.inputIcon}>
              <input type={showPass?'text':'password'} value={form.password} onChange={e => set('password', e.target.value)} placeholder="Your password" style={{paddingRight:'44px'}} />
              <button type="button" className={styles.eyeBtn} onClick={() => setShowPass(!showPass)}>
                {showPass ? <EyeOff size={15}/> : <Eye size={15}/>}
              </button>
            </div>
            {errors.password && <span className={styles.error}>{errors.password}</span>}
          </div>
          <div className={styles.forgotLink}><Link to="/forgot-password">Forgot password?</Link></div>
          <button type="submit" className="btn btn-accent" style={{width:'100%'}} disabled={loading}>
            {loading ? <span className="spinner" /> : 'Sign in'}
          </button>
          <p className={styles.switchLink}>Don't have an account? <Link to="/register">Create one</Link></p>
        </form>
      </div>
    </div>
  )
}
