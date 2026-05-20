import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ShoppingBag, ArrowLeft, Check, Ruler, Truck } from 'lucide-react'
import { productsDB } from '../utils/storage'
import { useCart, useToast } from '../context/AppContext'
import styles from './ProductDetail.module.css'

export default function ProductDetail() {
  const { id } = useParams()
  const product = productsDB.getById(id)
  const { addItem } = useCart()
  const toast = useToast()
  const navigate = useNavigate()
  const [selectedSize, setSelectedSize] = useState(null)
  const [added, setAdded] = useState(false)

  if (!product) return (
    <div className={styles.notFound}>
      <div style={{fontFamily:'var(--font-display)', fontSize:'80px', color:'var(--border)'}}>404</div>
      <p className="text-muted">Product not found</p>
      <Link to="/shop" className="btn btn-ghost" style={{marginTop:'16px'}}>Back to shop</Link>
    </div>
  )

  const handleAdd = () => {
    if (!selectedSize) { toast('Please select a size', 'error'); return }
    addItem(product, selectedSize)
    setAdded(true)
    toast(`${product.name} added to cart`, 'success')
    setTimeout(() => setAdded(false), 2000)
  }

  const related = productsDB.getActive().filter(p => p.id !== id && p.category === product.category).slice(0, 3)

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <Link to="/shop" className={styles.back}><ArrowLeft size={14} /> Back to shop</Link>

        <div className={styles.grid}>
          {/* Image */}
          <div className={styles.imageArea}>
            <div className={styles.mainImage}>
              <span style={{fontFamily:'var(--font-display)', fontSize:'120px', color:'var(--border2)', opacity:0.5}}>
                {product.category === 'Tops' ? '01' : product.category === 'Bottoms' ? '02' : '03'}
              </span>
              <span style={{fontSize:'11px', letterSpacing:'3px', color:'var(--accent)', marginTop:'12px'}}>
                {product.category}
              </span>
            </div>
            <div className={styles.thumbnails}>
              {[1,2,3].map(i => (
                <div key={i} className={styles.thumb}>
                  <span style={{fontFamily:'var(--font-display)', fontSize:'24px', color:'var(--border2)'}}>0{i}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Info */}
          <div className={styles.infoArea}>
            <div className={styles.categoryTag}>{product.category}</div>
            <h1 className={styles.productName}>{product.name}</h1>
            <div className={styles.price}>R {product.price.toLocaleString()}</div>

            {product.stock < 5 && product.stock > 0 && (
              <div className="badge badge-warning" style={{width:'fit-content'}}>Only {product.stock} left in stock</div>
            )}

            <p className={styles.description}>{product.description}</p>

            <div className={styles.section}>
              <div className={styles.sectionLabel}>Select size</div>
              <div className={styles.sizeGrid}>
                {product.sizes.map(s => (
                  <button
                    key={s}
                    className={`${styles.sizeBtn} ${selectedSize === s ? styles.sizeBtnActive : ''}`}
                    onClick={() => setSelectedSize(s)}
                  >{s}</button>
                ))}
              </div>
              <Link to="/size-guide" className={styles.sizeGuideLink}>
                <Ruler size={12} /> Size guide
              </Link>
            </div>

            <button
              className={`btn btn-accent ${styles.addBtn}`}
              onClick={handleAdd}
              disabled={product.stock === 0}
            >
              {added ? <><Check size={16} /> Added to bag</> : <><ShoppingBag size={16} /> Add to bag</>}
            </button>

            {product.stock === 0 && (
              <button className="btn btn-outline" style={{width:'100%'}}>Notify me when back in stock</button>
            )}

            <div className={styles.shippingNote}>
              <Truck size={14} />
              <span>Made to order — allow 7–10 business days before dispatch. Free shipping on orders over R800.</span>
            </div>

            <div className={styles.detailsList}>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Material</span>
                <span className={styles.detailValue}>100% cotton, 280gsm</span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Fit</span>
                <span className={styles.detailValue}>Unisex — size down for closer fit</span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Care</span>
                <span className={styles.detailValue}>Cold wash, hang dry</span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Origin</span>
                <span className={styles.detailValue}>Handmade in Durban, ZA</span>
              </div>
            </div>
          </div>
        </div>

        {/* Related */}
        {related.length > 0 && (
          <div className={styles.related}>
            <div className={styles.relatedTitle}>You might also like</div>
            <div className={styles.relatedGrid}>
              {related.map(p => (
                <Link key={p.id} to={`/product/${p.id}`} className={styles.relatedCard}>
                  <div className={styles.relatedImage}>
                    <span style={{fontFamily:'var(--font-display)', fontSize:'40px', color:'var(--border2)'}}>{p.category === 'Tops' ? '01' : '02'}</span>
                  </div>
                  <div style={{padding:'12px'}}>
                    <div style={{fontSize:'10px', letterSpacing:'2px', color:'var(--accent)'}}>{p.category}</div>
                    <div style={{fontSize:'14px', color:'var(--light)', marginTop:'4px'}}>{p.name}</div>
                    <div style={{fontSize:'14px', fontFamily:'var(--font-mono)', color:'var(--white)', marginTop:'4px'}}>R {p.price.toLocaleString()}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
