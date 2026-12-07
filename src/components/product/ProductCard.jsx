import { Link } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { Heart, Check } from 'lucide-react'
import { formatCurrency, getDiscountPercent, getEffectivePrice } from '../../utils/format'
import { useCartStore, useToastStore } from '../../stores/cartStore'
import { useAuthStore } from '../../stores/authStore'
import { toggleWishlist } from '../../services/wishlistService'

export default function ProductCard({ product, onWishlist }) {
  const addItem = useCartStore((s) => s.addItem)
  const push = useToastStore((s) => s.push)
  const profile = useAuthStore((s) => s.profile)
  const [added, setAdded] = useState(false)
  const [imgLoaded, setImgLoaded] = useState(false)
  const addedTimer = useRef(0)
  const imgRef = useRef(null)
  useEffect(() => () => window.clearTimeout(addedTimer.current), [])
  const price = getEffectivePrice(product)
  const base = Number(product.base_price || 0)
  const discount = getDiscountPercent(base, product.sale_price)
  const image = product.main_image_url || product.images?.[0]?.image_url || '/assets/photos/categories/category-iphone.webp'

  useEffect(() => {
    setImgLoaded(Boolean(imgRef.current?.complete))
  }, [image])

  const metaParts = [
    product.storage_capacity,
    product.color,
    product.condition,
    product.battery_health ? `BH ${product.battery_health}%` : null,
  ].filter(Boolean)

  const handleAdd = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const stock = product.variants?.length ? Math.max(...product.variants.map((v) => Number(v.stock || 0))) : Number(product.stock || 0)
    if (stock <= 0) {
      push({ tone: 'error', message: 'Stok produk sedang habis.' })
      return
    }
    if (product.variants?.length) {
      push({ tone: 'info', message: 'Pilih varian di halaman detail produk.' })
      return
    }
    addItem({
      product_id: product.id,
      variant_id: null,
      name: product.name,
      variant_name: null,
      price,
      quantity: 1,
      stock,
      image_url: image,
      sku: product.sku || null,
      slug: product.slug,
    })
    push({ tone: 'success', message: 'Produk ditambahkan ke keranjang.' })
    setAdded(true)
    window.clearTimeout(addedTimer.current)
    addedTimer.current = window.setTimeout(() => setAdded(false), 1400)
  }

  const handleWishlist = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (onWishlist) {
      onWishlist(product)
      return
    }
    if (!profile?.id) {
      push({ tone: 'info', message: 'Masuk terlebih dahulu untuk menyimpan wishlist.' })
      return
    }
    const { data, error } = await toggleWishlist(profile.id, product.id)
    if (error) {
      push({ tone: 'error', message: error.message || 'Gagal memperbarui wishlist.' })
      return
    }
    push({ tone: 'success', message: data?.wished ? 'Ditambahkan ke wishlist.' : 'Dihapus dari wishlist.' })
  }

  return (
    <Link to={`/products/${product.slug}`} className="group card-surface card-interactive overflow-hidden">
      <div className="card-media relative aspect-[4/4.6] overflow-hidden">
        <img ref={imgRef} src={image} alt={product.name} onLoad={() => setImgLoaded(true)} onError={() => setImgLoaded(true)} className={`img-smooth h-full w-full object-cover ${imgLoaded ? 'is-loaded' : ''}`} loading="lazy" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {product.is_new && <span className="badge badge-dark">Baru</span>}
          {product.condition && !product.is_new && <span className="badge badge-glass">{product.condition}</span>}
          {discount > 0 && <span className="badge badge-accent">-{discount}%</span>}
          {Number(product.stock || 0) <= 0 && !product.variants?.length && <span className="badge badge-glass">Stok Habis</span>}
        </div>
        <button onClick={handleWishlist} className="glass-fab absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:text-[var(--color-accent)]" aria-label="Wishlist">
          <Heart size={17} />
        </button>
      </div>
      <div className="p-4 border-t border-white/75 bg-gradient-to-b from-white/45 to-transparent">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-ink-faint)]">{product.category?.name || 'Apple Product'}</p>
        <h3 className="mt-2 text-[15px] font-semibold leading-6 text-[var(--color-ink)] transition-colors duration-200 group-hover:text-[#0F0F14] line-clamp-2 min-h-[48px]">{product.name}</h3>
        {metaParts.length > 0 && <p className="mt-1 text-xs text-[var(--color-ink-muted)] line-clamp-1">{metaParts.join(' · ')}</p>}
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-base font-bold text-[var(--color-ink)]">{formatCurrency(price)}</span>
          {discount > 0 && <span className="text-sm text-[#9A9AA0] line-through">{formatCurrency(base)}</span>}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-xs text-[var(--color-ink-faint)]">{product.variants?.length ? `${product.variants.length} varian` : `Stok ${product.stock ?? 0}`}</span>
          <button onClick={handleAdd} aria-live="polite" className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${added ? 'glass-pill text-[var(--color-success)]' : 'glass-action-pill'}`}>
            {added ? <span key="added" className="animate-pop inline-flex items-center gap-1"><Check size={14} strokeWidth={2.5} /> Ditambahkan</span> : '+ Keranjang'}
          </button>
        </div>
      </div>
    </Link>
  )
}
