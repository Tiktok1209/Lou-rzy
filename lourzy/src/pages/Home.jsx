import { Link } from 'react-router-dom'
import { ArrowRight, Zap, Shield, Truck, RotateCcw } from 'lucide-react'
import { productsDB } from '../utils/storage'
import ProductCard from '../components/ProductCard'
import styles from './Home.module.css'

export default function Home() {
  const featured = productsDB.getActive().slice(0, 3)

  return (
    <div className={styles.page}>
      {/* Hero */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <div className={styles.heroEyebrow}>
            <span className="badge badge-accent">SS25 Collection</span>
          </div>
          <h1 className={styles.heroTitle}>
            WEAR<br />
            <span className={styles.heroAccent}>WHAT</span><br />
            YOU ARE.
          </h1>
          <p className={styles.heroSub}>
            Bold cuts. Unisex fits.<br />Handmade in Durban, South Africa.
          </p>
          <div className={styles.heroBtns}>
            <Link to="/shop" className="btn btn-accent">
              Shop now <ArrowRight size={14} />
            </Link>
            <Link to="/about" className="btn btn-outline">Our story</Link>
          </div>
        </div>
        <div className={styles.heroVisual}>
          <div className={styles.heroBox}>
            <span className={styles.heroNum}>001</span>
            <div className={styles.heroTag}>SS25</div>
          </div>
        </div>
      </section>

      {/* Features bar */}
      <section className={styles.features}>
        {[
          { icon: <Truck size={16} />, title: 'Free shipping', sub: 'On orders over R800' },
          { icon: <Zap size={16} />, title: 'Made to order', sub: '7–10 business days' },
          { icon: <RotateCcw size={16} />, title: 'Easy returns', sub: '30-day return policy' },
          { icon: <Shield size={16} />, title: 'POPIA compliant', sub: 'Your data is safe' },
        ].map((f, i) => (
          <div key={i} className={styles.feature}>
            <div className={styles.featureIcon}>{f.icon}</div>
            <div>
              <div className={styles.featureTitle}>{f.title}</div>
              <div className={styles.featureSub}>{f.sub}</div>
            </div>
          </div>
        ))}
      </section>

      {/* Featured products */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <div className={styles.sectionEyebrow}>New arrivals</div>
            <h2 className={styles.sectionTitle}>Fresh off the rack</h2>
          </div>
          <Link to="/shop" className="btn btn-ghost">
            View all <ArrowRight size={14} />
          </Link>
        </div>
        <div className={styles.productGrid}>
          {featured.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* Brand statement */}
      <section className={styles.statement}>
        <div className={styles.statementInner}>
          <div className={styles.statementText}>
            <span className={styles.statementLarge}>NO</span>
            <span className={styles.statementLarge}>RULES.</span>
            <span className={styles.statementLarge}>JUST</span>
            <span className={`${styles.statementLarge} ${styles.statementAccent}`}>LOU'RZY.</span>
          </div>
          <div className={styles.statementRight}>
            <p>We design clothing for people who dress on their own terms. No gender rules. No compromise on quality. Durban streetwear for everyone.</p>
            <Link to="/about" className="btn btn-outline" style={{marginTop: '24px'}}>
              About the brand <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <div className={styles.sectionEyebrow}>Shop by category</div>
            <h2 className={styles.sectionTitle}>Find your fit</h2>
          </div>
        </div>
        <div className={styles.catGrid}>
          {['Tops', 'Bottoms', 'Co-ords'].map((cat, i) => (
            <Link key={cat} to={`/shop?cat=${cat}`} className={styles.catCard}>
              <div className={styles.catNum}>0{i+1}</div>
              <div className={styles.catName}>{cat}</div>
              <ArrowRight size={16} className={styles.catArrow} />
            </Link>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className={styles.newsletter}>
        <div className={styles.newsletterInner}>
          <h3 className={styles.newsletterTitle}>Join the movement</h3>
          <p className={styles.newsletterSub}>Get early access to new drops, exclusive offers, and brand updates.</p>
          <form className={styles.newsletterForm} onSubmit={e => e.preventDefault()}>
            <input type="email" placeholder="your@email.com" className={styles.newsletterInput} />
            <button type="submit" className="btn btn-accent">Subscribe</button>
          </form>
          <p className={styles.newsletterConsent}>
            By subscribing, you consent to receiving marketing emails. See our <Link to="/privacy">privacy policy</Link> and <Link to="/popia">POPIA notice</Link>.
          </p>
        </div>
      </section>
    </div>
  )
}
