import { Link } from 'react-router-dom'
import { Shield, Mail, ArrowRight } from 'lucide-react'
import styles from './Static.module.css'

export function About() {
  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.eyebrow}>The brand</div>
        <h1 className={styles.title}>Lou'rzy is a<br /><span className={styles.accent}>Durban story.</span></h1>
      </div>
      <div className={styles.inner}>
        <div className={styles.storyGrid}>
          <div className={styles.storyText}>
            <p>Lou'rzy is a Durban-born streetwear label built on one idea: clothing shouldn't ask you to be less.</p>
            <p>Every piece is designed and made by hand in KwaZulu-Natal — cut for unisex bodies, built to last, and styled for people who move through the world on their own terms. No gender rules. No compromise on quality.</p>
            <p>The name Lou'rzy is personal. It's a mark of ownership — a reminder that what you put on your body should feel like yours.</p>
            <p>We design in small runs. We source fabrics locally where we can. We believe bold doesn't mean loud — it means intentional.</p>
            <p>This is Durban streetwear. Made for everyone.</p>
          </div>
          <div className={styles.storyVisual}>
            <div className={styles.bigLetter}>L</div>
            <div className={styles.storyTag}>EST. 2025 · DURBAN, ZA</div>
          </div>
        </div>
        <div className={styles.values}>
          {[
            { num:'01', title:'Made to order', body:'Every piece is made when you order it. No excess stock, no waste.' },
            { num:'02', title:'Unisex always', body:'Our fits are designed for every body. No gender rules here.' },
            { num:'03', title:'Local first', body:'We source fabrics locally where we can and manufacture in Durban.' },
            { num:'04', title:'Bold & intentional', body:'Every design choice is deliberate. Nothing is added without purpose.' },
          ].map(v => (
            <div key={v.num} className={styles.valueCard}>
              <div className={styles.valueNum}>{v.num}</div>
              <div className={styles.valueTitle}>{v.title}</div>
              <div className={styles.valueBody}>{v.body}</div>
            </div>
          ))}
        </div>
        <div className={styles.cta}>
          <h2 className={styles.ctaTitle}>Ready to shop?</h2>
          <Link to="/shop" className="btn btn-accent">Shop the collection <ArrowRight size={14} /></Link>
        </div>
      </div>
    </div>
  )
}

export function POPIANotice() {
  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.eyebrow}>Legal</div>
        <h1 className={styles.title}>POPIA Notice</h1>
        <p className={styles.heroSub}>Protection of Personal Information Act · Last updated: January 2025</p>
      </div>
      <div className={styles.inner}>
        <div className={styles.legalDoc}>
          <div className={styles.legalAlert}>
            <Shield size={16} style={{color:'var(--accent)', flexShrink:0}} />
            <div>Lou'rzy is committed to protecting your personal information in accordance with the Protection of Personal Information Act 4 of 2013 (POPIA). Our Information Officer is contactable at <strong>admin@lourzy.com</strong>.</div>
          </div>
          {[
            { title: '1. Who we are', body: 'Lou\'rzy is a clothing brand registered and operating in South Africa. Our registered address is Durban, KwaZulu-Natal. We are the Responsible Party as defined under POPIA.' },
            { title: '2. What personal information we collect', body: 'We collect: your full name, email address, phone number (optional), delivery address, order history, and payment-related information (processed via secure third-party gateways — we do not store card details). We also collect IP addresses and browser information for security purposes.' },
            { title: '3. Why we collect it', body: 'Your personal information is collected for the following purposes: (a) to process and fulfill your orders; (b) to manage your account; (c) to communicate with you about your orders; (d) to send marketing communications (only with your explicit consent); (e) to comply with our legal obligations; (f) to improve our services.' },
            { title: '4. Legal basis for processing', body: 'We process your personal information on the following legal grounds: (a) your explicit consent (e.g. for marketing communications); (b) performance of a contract (i.e. your order); (c) compliance with a legal obligation; (d) our legitimate interests, where these do not override your rights.' },
            { title: '5. Your rights under POPIA', body: 'You have the right to: (a) know whether we hold your personal information; (b) access your personal information; (c) request correction of inaccurate information; (d) request deletion of your information; (e) object to processing; (f) lodge a complaint with the Information Regulator at inforeg.org.za.' },
            { title: '6. How to exercise your rights', body: 'Submit a written request to admin@lourzy.com. We will respond within 30 days. We may need to verify your identity before processing the request.' },
            { title: '7. Data retention', body: 'We retain your personal information for as long as your account is active and for up to 5 years after your last transaction, unless a longer period is required by law (e.g. for tax purposes).' },
            { title: '8. Third parties', body: 'We share your information only with: payment processors (PayFast, Stripe); shipping providers (for delivery); IT service providers (for hosting). All third parties are contractually required to maintain the confidentiality of your information.' },
            { title: '9. Security', body: 'We implement appropriate technical and organisational measures to protect your personal information against unauthorised access, disclosure, alteration, or destruction. Passwords are hashed and never stored in plain text.' },
            { title: '10. Contact', body: 'Information Officer: admin@lourzy.com | Lou\'rzy, Durban, KwaZulu-Natal, South Africa | For complaints: Information Regulator — inforeg.org.za' },
          ].map(s => (
            <div key={s.title} className={styles.legalSection}>
              <h3 className={styles.legalSectionTitle}>{s.title}</h3>
              <p className={styles.legalSectionBody}>{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function Privacy() {
  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.eyebrow}>Legal</div>
        <h1 className={styles.title}>Privacy Policy</h1>
        <p className={styles.heroSub}>Last updated: January 2025</p>
      </div>
      <div className={styles.inner}>
        <div className={styles.legalDoc}>
          <p className={styles.legalIntro}>This policy describes how Lou'rzy collects, uses, and protects your information. For POPIA-specific rights, see our <Link to="/popia">POPIA notice</Link>.</p>
          {[
            { title: 'Information we collect', body: 'Account information (name, email, phone), order data, payment information (via third-party processors), device and usage data, and communications with us.' },
            { title: 'Cookies', body: 'We use essential cookies for session management and cart functionality. We do not use third-party advertising cookies. You may disable cookies in your browser settings, but some features may not function correctly.' },
            { title: 'Marketing', body: 'We only send marketing emails with your explicit consent. You can unsubscribe at any time via the link in any email, or by emailing admin@lourzy.com.' },
            { title: 'Data security', body: 'All data is transmitted over HTTPS. Passwords are hashed using industry-standard algorithms. We do not store payment card details.' },
            { title: 'Your choices', body: 'You may access, update, or delete your account data at any time from your account settings. For full data deletion requests, contact admin@lourzy.com.' },
            { title: 'Changes', body: 'We will notify you of material changes to this policy by email or a notice on our website.' },
          ].map(s => (
            <div key={s.title} className={styles.legalSection}>
              <h3 className={styles.legalSectionTitle}>{s.title}</h3>
              <p className={styles.legalSectionBody}>{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function SizeGuide() {
  const tops = [
    { size:'XS', chest:'88–92', shoulder:'42', length:'66', fits:'UK 6–8 / US 2–4' },
    { size:'S',  chest:'93–98', shoulder:'44', length:'68', fits:'UK 8–10 / US 4–6' },
    { size:'M',  chest:'99–104', shoulder:'46', length:'70', fits:'UK 10–12 / US 6–8' },
    { size:'L',  chest:'105–112', shoulder:'48', length:'73', fits:'UK 12–14 / US 8–10' },
    { size:'XL', chest:'113–120', shoulder:'50', length:'75', fits:'UK 14–16 / US 10–12' },
    { size:'XXL', chest:'121–130', shoulder:'52', length:'78', fits:'UK 16–18 / US 12–14' },
  ]
  const bottoms = [
    { size:'XS', waist:'62–66', hip:'86–90', inseam:'74', fits:'UK 6–8 / US 2–4' },
    { size:'S',  waist:'67–72', hip:'91–96', inseam:'75', fits:'UK 8–10 / US 4–6' },
    { size:'M',  waist:'73–78', hip:'97–102', inseam:'76', fits:'UK 10–12 / US 6–8' },
    { size:'L',  waist:'79–86', hip:'103–110', inseam:'77', fits:'UK 12–14 / US 8–10' },
    { size:'XL', waist:'87–94', hip:'111–118', inseam:'78', fits:'UK 14–16 / US 10–12' },
    { size:'XXL', waist:'95–104', hip:'119–128', inseam:'79', fits:'UK 16–18 / US 12–14' },
  ]
  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.eyebrow}>Fit guide</div>
        <h1 className={styles.title}>Size Guide</h1>
        <p className={styles.heroSub}>All measurements are body measurements in cm. Lou'rzy pieces are cut with an intentional oversized silhouette — size down for a closer fit.</p>
      </div>
      <div className={styles.inner}>
        <div className={styles.sizeSection}>
          <h2 className={styles.sizeTitle}>Tops & Co-ords</h2>
          <div style={{overflowX:'auto'}}>
            <table className="data-table">
              <thead><tr><th>Size</th><th>Chest (cm)</th><th>Shoulder (cm)</th><th>Length (cm)</th><th>Equivalent</th></tr></thead>
              <tbody>{tops.map(r => <tr key={r.size}><td className="mono" style={{color:'var(--accent)'}}>{r.size}</td><td>{r.chest}</td><td>{r.shoulder}</td><td>{r.length}</td><td style={{fontSize:'12px'}}>{r.fits}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
        <div className={styles.sizeSection}>
          <h2 className={styles.sizeTitle}>Bottoms</h2>
          <div style={{overflowX:'auto'}}>
            <table className="data-table">
              <thead><tr><th>Size</th><th>Waist (cm)</th><th>Hip (cm)</th><th>Inseam (cm)</th><th>Equivalent</th></tr></thead>
              <tbody>{bottoms.map(r => <tr key={r.size}><td className="mono" style={{color:'var(--accent)'}}>{r.size}</td><td>{r.waist}</td><td>{r.hip}</td><td>{r.inseam}</td><td style={{fontSize:'12px'}}>{r.fits}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
        <div className={styles.sizeNote}>
          <strong>How to measure:</strong> Chest — measure around the fullest part of your chest, keeping the tape horizontal. Waist — measure around your natural waistline. Hip — measure around the fullest part of your hips. Inseam — measure from the crotch to the ankle.
        </div>
      </div>
    </div>
  )
}

export function NotFound() {
  return (
    <div className={styles.notFound}>
      <div className={styles.notFoundNum}>404</div>
      <h2 className={styles.notFoundTitle}>Page not found</h2>
      <p className="text-muted">This page doesn't exist or has been moved.</p>
      <Link to="/" className="btn btn-accent" style={{marginTop:'24px'}}>Back home</Link>
    </div>
  )
}
