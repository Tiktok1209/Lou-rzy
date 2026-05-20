import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ShoppingBag, Eye } from 'lucide-react'
import { useCart, useToast } from '../context/AppContext'
import styles from './ProductCard.module.css'

const CATEGORY_ICONS = { 'Tops': '01', 'Bottoms': '02', 'Co-ords': '03' }

export default function ProductCard({ product }) {
  const { addItem } = useCart()
  const toast = useToast()
  const [hovered, setHovered] = useState(false)
  const [selectedSize, setSelectedSize] = useState(null)

  const handleAddToCart = (e) => {
    e.preventDefault()
    if (!selectedSize) {
      toast('Select a size first', 'error')
      return
    }
    addItem(product, selectedSize)
    toast(`${product.name} added to cart`, 'success')
  }

  return (
    <div className={styles.card} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <Link to={`/product/${product.id}`} className={styles.imageWrap}>
        <div className={styles.image}>
          <div className={styles.imagePlaceholder}>
            <span className={styles.catNum}>{CATEGORY_ICONS[product.category] || '00'}</span>
            <span className={styles.catLabel}>{product.category}</span>
          </div>
          {product.stock < 5 && product.stock > 0 && (
            <div className={styles.lowStock}>Only {product.stock} left</div>
          )}
          {product.stock === 0 && (
            <div className={styles.soldOut}>Sold out</div>
          )}
        </div>
        <div className={`${styles.overlay} ${hovered ? styles.overlayVisible : ''}`}>
          <Eye size={16} /> Quick view
        </div>
      </Link>

      <div className={styles.info}>
        <div className={styles.meta}>
          <span className={styles.category}>{product.category}</span>
          <span className={styles.price}>R {product.price.toLocaleString()}</span>
        </div>
        <Link to={`/product/${product.id}`} className={styles.name}>{product.name}</Link>

        <div className={styles.sizes}>
          {product.sizes.map(s => (
            <button
              key={s}
              className={`${styles.sizeBtn} ${selectedSize === s ? styles.sizeBtnActive : ''}`}
              onClick={() => setSelectedSize(s)}
            >{s}</button>
          ))}
        </div>

        <button
          className={`btn btn-accent ${styles.addBtn}`}
          onClick={handleAddToCart}
          disabled={product.stock === 0}
        >
          <ShoppingBag size={14} />
          {product.stock === 0 ? 'Sold out' : 'Add to bag'}
        </button>
      </div>
    </div>
  )
}
