import { useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Mail, Phone, Check, AlertCircle, RefreshCw, Shield } from 'lucide-react'
import { authAPI, token } from '../utils/api'
import { useAuth, useToast } from '../context/AppContext'
import styles from './Auth.module.css'

export default function Register() {
  const [step, setStep]               = useState('details')
  const [showPass, setShowPass]       = useState(false)
  const [loading, setLoading]         = useState(false)
  const [otpMethod, setOtpMethod]     = useState('email')
  const [otp, setOtp]                 = useState(['','','','','',''])
  const [pendingEmail, setPendingEmail] = useState('')
  const otpRefs = useRef([])
  const toast    = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '',
    password: '', confirmPassword: '',
    consentPOPIA: false, consentMarketing: false,
  })
  const [errors, setErrors] = useState({})

  const validate = () => {
    const e = {}
    if (!form.firstName.trim())  e.firstName       = 'Required'
    if (!form.lastName.trim())   e.lastName        = 'Required'
    if (!form.email.includes('@')) e.email          = 'Enter a valid email'
    if (form.phone && !/^[+\d\s]{7,20}$/.test(form.phone)) e.phone = 'Enter a valid phone number'
    if (form.password.length < 8)        e.password = 'At least 8 characters'
    if (!/[A-Z]/.test(form.password))    e.password = 'Must include an uppercase letter'
    if (!/[0-9]/.test(form.password))    e.password = 'Must include a number'
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match'
    if (!form.consentPOPIA) e.consentPOPIA = 'You must accept to continue'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      await authAPI.register({
        firstName:        form.firstName,
        lastName:         form.lastName,
        email:            form.email,
        phone:            form.phone,
        password:         form.password,
        consentPOPIA:     form.consentPOPIA,
        consentMarketing: form.consentMarketing,
        otpMethod,
      })
      setPendingEmail(form.email)
      setStep('verify')
      toast(`Verification code sent to ${form.email}`, 'info')
    } catch (err) {
      toast(err.message || 'Registration failed', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleOtpChange = (val, idx) => {
    if (!/^\d?$/.test(val)) return
    const next = [...otp]; next[idx] = val; setOtp(next)
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus()
    if (!val && idx > 0) otpRefs.current[idx - 1]?.focus()
  }

  const handleVerify = async (e) => {
    e.preventDefault()
    const code = otp.join('')
    if (code.length !== 6) { toast('Enter the full 6-digit code', 'error'); return }
    setLoading(true)
    try {
      const data = await authAPI.verifyOTP(pendingEmail, code)
      token.set(data.token)
      setStep('done')
      toast('Account verified!', 'success')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const resendOTP = async () => {
    try {
      await authAPI.resendOTP(pendingEmail)
      setOtp(['','','','','',''])
      toast('New code sent', 'info')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  if (step === 'done') return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.successIcon}><Check size={28} /></div>
        <h2 className={styles.title}>You're verified</h2>
        <p className={styles.sub}>Your Lou'rzy account is ready. Time to shop.</p>
        <button className="btn btn-accent" style={{width:'100%',marginTop:'24px'}} onClick={() => navigate('/account')}>
          Go to my account
        </button>
      </div>
    </div>
  )

  if (step === 'verify') return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.stepIndicator}>
          <span className={styles.stepDone}>1</span>
          <div className={styles.stepLine} />
          <span className={styles.stepActive}>2</span>
        </div>
        <h2 className={styles.title}>Check your {otpMethod === 'email' ? 'email' : 'phone'}</h2>
        <p className={styles.sub}>
          We sent a 6-digit code to <strong>{pendingEmail}</strong>.<br />
          It expires in 10 minutes.
        </p>
        <form onSubmit={handleVerify} className={styles.form}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Verification code</label>
            <div className="otp-grid">
              {otp.map((v, i) => (
                <input
                  key={i}
                  ref={el => otpRefs.current[i] = el}
                  type="text" inputMode="numeric" maxLength={1}
                  value={v} onChange={e => handleOtpChange(e.target.value, i)}
                  className="otp-input"
                />
              ))}
            </div>
          </div>
          <button type="submit" className="btn btn-accent" style={{width:'100%'}} disabled={loading}>
            {loading ? <span className="spinner" /> : 'Verify account'}
          </button>
          <button type="button" className={styles.resendBtn} onClick={resendOTP}>
            <RefreshCw size={12} /> Resend code
          </button>
        </form>
      </div>
    </div>
  )

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.stepIndicator}>
          <span className={styles.stepActive}>1</span>
          <div className={styles.stepLine} />
          <span className={styles.stepInactive}>2</span>
        </div>
        <h2 className={styles.title}>Create account</h2>
        <p className={styles.sub}>Join Lou'rzy — bold streetwear from Durban.</p>
        <form onSubmit={handleRegister} className={styles.form}>
          <div className={styles.row}>
            <div className={styles.formGroup}>
              <label className={styles.label}>First name</label>
              <input value={form.firstName} onChange={e => set('firstName', e.target.value)} placeholder="Thabo" />
              {errors.firstName && <span className={styles.error}>{errors.firstName}</span>}
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Last name</label>
              <input value={form.lastName} onChange={e => set('lastName', e.target.value)} placeholder="Dlamini" />
              {errors.lastName && <span className={styles.error}>{errors.lastName}</span>}
            </div>
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label}>Email address *</label>
            <div className={styles.inputIcon}>
              <Mail size={15} className={styles.icon} />
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="you@email.com" style={{paddingLeft:'40px'}} />
            </div>
            {errors.email && <span className={styles.error}>{errors.email}</span>}
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label}>Phone <span className={styles.optional}>(optional)</span></label>
            <div className={styles.inputIcon}>
              <Phone size={15} className={styles.icon} />
              <input type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+27 83 123 4567" style={{paddingLeft:'40px'}} />
            </div>
            {errors.phone && <span className={styles.error}>{errors.phone}</span>}
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label}>Password *</label>
            <div className={styles.inputIcon}>
              <input type={showPass ? 'text' : 'password'} value={form.password} onChange={e => set('password', e.target.value)} placeholder="Min 8 chars, 1 uppercase, 1 number" style={{paddingRight:'44px'}} />
              <button type="button" className={styles.eyeBtn} onClick={() => setShowPass(!showPass)}>
                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {errors.password && <span className={styles.error}>{errors.password}</span>}
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label}>Confirm password *</label>
            <input type="password" value={form.confirmPassword} onChange={e => set('confirmPassword', e.target.value)} placeholder="Repeat your password" />
            {errors.confirmPassword && <span className={styles.error}>{errors.confirmPassword}</span>}
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label}>Verification method</label>
            <div className={styles.methodRow}>
              <button type="button" className={`${styles.methodBtn} ${otpMethod==='email'?styles.methodActive:''}`} onClick={() => setOtpMethod('email')}><Mail size={14}/> Email</button>
              <button type="button" className={`${styles.methodBtn} ${otpMethod==='sms'?styles.methodActive:''}`} onClick={() => setOtpMethod('sms')}><Phone size={14}/> SMS</button>
            </div>
          </div>
          <div className={styles.divider} />
          <div className={styles.consentSection}>
            <div className={styles.consentTitle}><Shield size={14} style={{color:'var(--accent)'}}/> POPIA Consent (Required)</div>
            <div className={styles.checkbox}>
              <input type="checkbox" id="popia" checked={form.consentPOPIA} onChange={e => set('consentPOPIA', e.target.checked)} style={{width:'auto'}} />
              <label htmlFor="popia" className={styles.checkLabel}>
                I consent to Lou'rzy collecting and processing my personal information as described in the <Link to="/popia">POPIA notice</Link> and <Link to="/privacy">privacy policy</Link>.
              </label>
            </div>
            {errors.consentPOPIA && <span className={styles.error}>{errors.consentPOPIA}</span>}
            <div className={styles.checkbox} style={{marginTop:'10px'}}>
              <input type="checkbox" id="marketing" checked={form.consentMarketing} onChange={e => set('consentMarketing', e.target.checked)} style={{width:'auto'}} />
              <label htmlFor="marketing" className={styles.checkLabel}>
                I agree to receive marketing emails from Lou'rzy (optional).
              </label>
            </div>
          </div>
          <button type="submit" className="btn btn-accent" style={{width:'100%'}} disabled={loading}>
            {loading ? <span className="spinner" /> : 'Create account & verify'}
          </button>
          <p className={styles.switchLink}>Already have an account? <Link to="/login">Sign in</Link></p>
        </form>
      </div>
    </div>
  )
}
