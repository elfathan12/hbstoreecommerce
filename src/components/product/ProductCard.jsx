import { Link, useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { Heart, Check } from 'lucide-react'
import { formatCurrency, getDiscountPercent, getEffectivePrice } from '../../utils/format'
import { useCartStore, useToastStore } from '../../stores/cartStore'
import { useAuthStore } from '../../stores/authStore'
import { toggleWishlist } from '../../services/wishlistService'
import { startDirectCheckout } from '../../utils/directCheckout'

export default function ProductCard({ product, onWishlist }) {
  const addItem = useCartStore((s) => s.addItem)
  const push = useToastStore((s) => s.push)
  const profile = useAuthStore((s) => s.profile)
  const navigate = useNavigate()
  const [added, setAdded] = useState(false)
  const [imgLoaded, setImgLoaded] = useState(false)
  const addedTimer = useRef(0)
  const imgRef = useRef(null)
  useEffect(() => () => window.clearTimeout(addedTimer.current), [])
  const price = getEffectivePrice(product)
  const base = Number(product.base_price || 0)
  const discount = getDiscountPercent(base, product.sale_price)
  const image = product.main_image_url || product.images?.[0]?.image_url || '/assets/photos/categories/category-iphone.webp'

  const activeVariants = (product.variants || []).filter((v) => v.is_active !== false)
  const hasVariants = activeVariants.length > 0
  const defaultVariant = hasVariants ? (activeVariants.find((v) => Number(v.stock || 0) > 0) || null) : null
  const stock = hasVariants
    ? activeVariants.reduce((max, v) => Math.max(max, Number(v.stock || 0)), 0)
    : Number(product.stock || 0)
  const isOutOfStock = stock <= 0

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
    if (isOutOfStock) {
      push({ tone: 'error', message: 'Stok produk sedang habis.' })
      return
    }
    if (hasVariants) {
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

  const handleBuyNow = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (isOutOfStock) {
      push({ tone: 'error', message: 'Stok produk sedang habis.' })
      return
    }
    const itemPrice = defaultVariant ? getEffectivePrice(defaultVariant) : price
    const itemStock = defaultVariant ? Number(defaultVariant.stock || 0) : stock
    startDirectCheckout({
      item: {
        product_id: product.id,
        variant_id: defaultVariant?.id || null,
        name: product.name,
        variant_name: defaultVariant?.variant_name || null,
        price: itemPrice,
        quantity: 1,
        stock: itemStock,
        image_url: image,
        sku: defaultVariant?.sku || product.sku || null,
        slug: product.slug,
      },
      profile,
      navigate,
      push,
    })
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
    <Link to={`/products/${product.slug}`} className="group card-surface card-interactive flex flex-col overflow-hidden">
      <div className="card-media relative aspect-[4/4.6] overflow-hidden">
        <img ref={imgRef} src={image} alt={product.name} onLoad={() => setImgLoaded(true)} onError={() => setImgLoaded(true)} className={`img-smooth h-full w-full object-cover ${imgLoaded ? 'is-loaded' : ''}`} loading="lazy" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {product.is_new && <span className="badge badge-dark">Baru</span>}
          {product.condition && !product.is_new && <span className="badge badge-glass">{product.condition}</span>}
          {discount > 0 && <span className="badge badge-accent">-{discount}%</span>}
          {isOutOfStock && <span className="badge badge-glass">Stok Habis</span>}
        </div>
        <button type="button" onClick={handleWishlist} className="glass-fab absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:text-[var(--color-accent)]" aria-label="Wishlist">
          <Heart size={17} />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-4 border-t border-white/75 bg-gradient-to-b from-white/45 to-transparent">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-ink-faint)] truncate">{product.category?.name || 'Apple Product'}</p>
          <span className="shrink-0 text-[11px] font-medium text-[var(--color-ink-faint)]">{hasVariants ? `${activeVariants.length} varian` : `Stok ${stock}`}</span>
        </div>
        <h3 className="mt-2 text-[15px] font-semibold leading-6 text-[var(--color-ink)] transition-colors duration-200 group-hover:text-[#0F0F14] line-clamp-2 min-h-[48px]">{product.name}</h3>
        <p className="mt-1 text-xs text-[var(--color-ink-muted)] line-clamp-1 min-h-[16px]">{metaParts.length > 0 ? metaParts.join(' · ') : '\u00A0'}</p>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-base font-bold text-[var(--color-ink)]">{formatCurrency(price)}</span>
          {discount > 0 && <span className="text-sm text-[#9A9AA0] line-through">{formatCurrency(base)}</span>}
        </div>
        <div
          onClick={(e) => {
            if (isOutOfStock) {
              e.preventDefault()
              e.stopPropagation()
            }
          }}
          className="mt-auto pt-3.5 grid grid-cols-2 gap-2"
        >
          <button
            type="button"
            onClick={handleAdd}
            disabled={isOutOfStock}
            aria-live="polite"
            className={`inline-flex h-9 items-center justify-center gap-1 rounded-full px-2.5 text-[11px] sm:text-xs font-semibold whitespace-nowrap ${added ? 'glass-pill text-[var(--color-success)]' : 'glass-action-pill'}`}
          >
            {added ? <span key="added" className="animate-pop inline-flex items-center gap-1"><Check size={13} strokeWidth={2.5} /> Ditambah</span> : '+ Keranjang'}
          </button>
          <button
            type="button"
            onClick={handleBuyNow}
            disabled={isOutOfStock}
            className="glass-buy-pill inline-flex h-9 items-center justify-center rounded-full px-2.5 text-[11px] sm:text-xs font-semibold whitespace-nowrap"
          >
            Beli Sekarang
          </button>
        </div>
      </div>
    </Link>
  )
}
