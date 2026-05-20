import { Link } from 'react-router-dom'
import { Mail, Share2, AtSign } from 'lucide-react'
import styles from './Footer.module.css'

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <div className={styles.logo}>LOU'RZY</div>
          <p className={styles.tagline}>Bold cuts. Unisex fits.<br />Durban made.</p>
          <div className={styles.socials}>
            <a href="#" aria-label="Instagram"><Share2 size={16} /></a>
            <a href="#" aria-label="Twitter"><AtSign size={16} /></a>
            <a href="mailto:hello@lourzy.com" aria-label="Email"><Mail size={16} /></a>
          </div>
        </div>

        <div className={styles.col}>
          <div className={styles.colTitle}>Shop</div>
          <Link to="/shop">All products</Link>
          <Link to="/shop?cat=Tops">Tops</Link>
          <Link to="/shop?cat=Bottoms">Bottoms</Link>
          <Link to="/shop?cat=Co-ords">Co-ords</Link>
        </div>

        <div className={styles.col}>
          <div className={styles.colTitle}>Help</div>
          <Link to="/size-guide">Size guide</Link>
          <Link to="/shipping">Shipping & returns</Link>
          <Link to="/contact">Contact us</Link>
          <Link to="/faq">FAQ</Link>
        </div>

        <div className={styles.col}>
          <div className={styles.colTitle}>Legal</div>
          <Link to="/privacy">Privacy policy</Link>
          <Link to="/terms">Terms of service</Link>
          <Link to="/popia">POPIA notice</Link>
        </div>
      </div>

      <div className={styles.bottom}>
        <span>© 2025 Lou'rzy. All rights reserved. Registered in South Africa.</span>
        <span className={styles.popia}>
          Protected under POPIA · Information Officer: admin@lourzy.com
        </span>
      </div>
    </footer>
  )
}
