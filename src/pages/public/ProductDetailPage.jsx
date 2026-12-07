import { useEffect, useRef, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { Minus, Plus, ShoppingBag, Heart, Shield, Truck, Check } from 'lucide-react'
import { getProductBySlug, listProducts } from '../../services/productService'
import { toggleWishlist, listWishlist } from '../../services/wishlistService'
import { formatCurrency, getDiscountPercent } from '../../utils/format'
import { useCartStore, useToastStore } from '../../stores/cartStore'
import { useAuthStore } from '../../stores/authStore'
import { PageLoading, EmptyState } from '../../components/common/States'
import ProductCard from '../../components/product/ProductCard'
import { startDirectCheckout } from '../../utils/directCheckout'

export default function ProductDetailPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])
  const [selectedImage, setSelectedImage] = useState('')
  const [selectedVariantId, setSelectedVariantId] = useState('')
  const [qty, setQty] = useState(1)
  const [wished, setWished] = useState(false)
  const [added, setAdded] = useState(false)
  const addedTimer = useRef(0)
  const addItem = useCartStore((s) => s.addItem)
  const push = useToastStore((s) => s.push)
  const profile = useAuthStore((s) => s.profile)

  useEffect(() => () => window.clearTimeout(addedTimer.current), [])

  useEffect(() => {
    let mounted = true
    setLoading(true)
    getProductBySlug(slug).then(async (r) => {
      if (!mounted) return
      const p = r.data
      setProduct(p)
      setSelectedImage(p?.main_image_url || p?.images?.[0]?.image_url || '')
      setSelectedVariantId(p?.variants?.[0]?.id || '')
      setQty(1)
      if (p?.category?.slug) {
        const rel = await listProducts({ categorySlug: p.category.slug, limit: 5 })
        if (mounted) setRelated((rel.data || []).filter((x) => x.id !== p.id).slice(0, 4))
      } else setRelated([])
      if (p?.id && profile?.id) {
        const wRes = await listWishlist(profile.id)
        if (mounted) setWished((wRes.data || []).some((item) => item.product_id === p.id))
      } else setWished(false)
      setLoading(false)
    })
    return () => {
      mounted = false
    }
  }, [slug, profile?.id])

  if (loading) return <PageLoading />
  if (!product) {
    return (
      <div className="container-page py-10">
        <EmptyState title="Produk tidak ditemukan" description="Produk mungkin sudah tidak tersedia atau tautan kurang tepat." action={<Link to="/products" className="btn btn-primary">Kembali ke Katalog</Link>} />
      </div>
    )
  }

  const variant = product.variants?.find((v) => v.id === selectedVariantId) || null
  const base = Number(variant?.price ?? product.base_price ?? 0)
  const sale = Number(variant?.sale_price ?? product.sale_price ?? 0)
  const price = sale > 0 && sale < base ? sale : base
  const discount = getDiscountPercent(base, sale)
  const stock = Number(variant?.stock ?? product.stock ?? 0)
  const images = Array.from(new Set([product.main_image_url, ...(product.images || []).map((i) => i.image_url)].filter(Boolean)))
  const specs = product.specifications && typeof product.specifications === 'object' ? product.specifications : {}

  const condition = variant?.condition || product.condition
  const batteryHealth = variant?.battery_health ?? product.battery_health
  const storage = variant?.storage_capacity || product.storage_capacity
  const color = variant?.color || product.color

  const addToCart = () => {
    if (stock <= 0) {
      push({ tone: 'error', message: 'Stok produk sedang habis.' })
      return
    }
    if (product.variants?.length && !variant) {
      push({ tone: 'error', message: 'Pilih varian terlebih dahulu.' })
      return
    }
    addItem({
      product_id: product.id,
      variant_id: variant?.id || null,
      name: product.name,
      variant_name: variant?.variant_name || null,
      price,
      quantity: qty,
      stock,
      image_url: selectedImage || images[0] || '',
      sku: variant?.sku || product.sku || null,
      slug: product.slug,
    })
    push({ tone: 'success', message: 'Produk ditambahkan ke keranjang.' })
    setAdded(true)
    window.clearTimeout(addedTimer.current)
    addedTimer.current = window.setTimeout(() => setAdded(false), 1400)
  }

  const handleBuyNow = () => {
    if (stock <= 0) {
      push({ tone: 'error', message: 'Stok produk sedang habis.' })
      return
    }
    if (product.variants?.length && !variant) {
      push({ tone: 'error', message: 'Pilih varian terlebih dahulu.' })
      return
    }
    startDirectCheckout({
      item: {
        product_id: product.id,
        variant_id: variant?.id || null,
        name: product.name,
        variant_name: variant?.variant_name || null,
        price,
        quantity: qty,
        stock,
        image_url: selectedImage || images[0] || '',
        sku: variant?.sku || product.sku || null,
        slug: product.slug,
      },
      profile,
      navigate,
      push,
    })
  }

  const onToggleWishlist = async () => {
    if (!profile?.id) {
      push({ tone: 'info', message: 'Silakan masuk terlebih dahulu untuk menyimpan wishlist.' })
      navigate('/login')
      return
    }
    const { data, error } = await toggleWishlist(profile.id, product.id)
    if (error) {
      push({ tone: 'error', message: error.message || 'Gagal memperbarui wishlist.' })
      return
    }
    setWished(Boolean(data?.wished))
    push({ tone: 'success', message: data?.wished ? 'Produk disimpan ke wishlist.' : 'Produk dihapus dari wishlist.' })
  }

  const structuredSpecs = [
    ...(product.brand ? [['Brand', product.brand]] : []),
    ...(product.model ? [['Model', product.model]] : []),
    ...(condition ? [['Kondisi', condition]] : []),
    ...(batteryHealth !== null && batteryHealth !== undefined ? [['Battery Health', `${batteryHealth}%`]] : []),
    ...(storage ? [['Kapasitas', storage]] : []),
    ...(color ? [['Warna', color]] : []),
    ...(variant?.chip ? [['Chip', variant.chip]] : []),
    ...(variant?.ram ? [['RAM', variant.ram]] : []),
    ...(variant?.screen_size ? [['Layar', variant.screen_size]] : []),
    ...(variant?.connectivity ? [['Konektivitas', variant.connectivity]] : []),
    ...Object.entries(specs),
  ]

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-[var(--color-ink-muted)] animate-fade-up">
        <Link to="/" className="hover:text-[var(--color-ink)]">Home</Link><span>/</span>
        <Link to="/products" className="hover:text-[var(--color-ink)]">Produk</Link>
        {product.category && <><span>/</span><Link to={`/products?category=${product.category.slug}`} className="hover:text-[var(--color-ink)]">{product.category.name}</Link></>}
        <span>/</span><span className="text-[var(--color-ink)]">{product.name}</span>
      </div>

      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <div className="hero-glass-frame overflow-hidden rounded-[26px] p-2 aspect-square animate-fade-up">
            <img key={selectedImage || images[0] || 'fallback'} src={selectedImage || images[0] || '/assets/photos/categories/category-iphone.webp'} alt={product.name} className="media-swap h-full w-full rounded-[18px] object-cover" />
          </div>
          {images.length > 1 && (
            <div className="mt-4 grid grid-cols-5 gap-3">
              {images.slice(0, 5).map((img, i) => (
                <button key={i} onClick={() => setSelectedImage(img)} className={`chip-interactive card-media group overflow-hidden rounded-xl aspect-square ${selectedImage === img ? 'ring-2 ring-[var(--color-accent)] shadow-[0_4px_14px_-4px_rgba(91,60,196,0.28)]' : 'glass-pill opacity-85 hover:opacity-100'}`}>
                  <img src={img} alt={`${product.name} ${i + 1}`} className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="stagger-appear">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--color-accent)]">{product.category?.name || 'Apple Product'}</p>
            {condition && <span className="badge badge-glass">{condition}</span>}
            {batteryHealth !== null && batteryHealth !== undefined && <span className="badge badge-accent">Battery Health {batteryHealth}%</span>}
          </div>
          <h1 className="mt-3 heading-1 text-[var(--color-ink)]">{product.name}</h1>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <span className="text-3xl font-bold tracking-tight text-[var(--color-ink)]">{formatCurrency(price)}</span>
            {discount > 0 && <span className="pb-1 text-lg text-[#9A9AA0] line-through">{formatCurrency(base)}</span>}
            {discount > 0 && <span className="badge badge-accent mb-1">Hemat {discount}%</span>}
          </div>
          <p className="mt-5 body-text">{product.short_description || 'Perangkat Apple pilihan dengan kualitas premium dan pengalaman penggunaan terbaik.'}</p>

          {product.variants?.length > 0 && (
            <div className="mt-7">
              <p className="field-label">Pilih Varian</p>
              <div className="flex flex-wrap gap-3">
                {product.variants.map((v) => (
                  <button key={v.id} onClick={() => { setSelectedVariantId(v.id); setQty(1) }} className={`chip-interactive rounded-xl px-4 py-3 text-sm font-medium ${selectedVariantId === v.id ? 'glass-chip-active' : 'glass-pill text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'}`}>
                    {v.variant_name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-5">
            <div>
              <p className="field-label">Jumlah</p>
              <div className="glass-subtle inline-flex items-center rounded-xl">
                <button className="inline-flex h-11 w-11 items-center justify-center rounded-l-xl text-[var(--color-ink-muted)] transition-[color,background-color,scale] duration-150 hover:bg-white/80 hover:text-[var(--color-ink)] active:scale-[0.96]" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Kurangi"><Minus size={16} /></button>
                <span key={qty} className="animate-pop w-10 text-center text-sm font-semibold">{qty}</span>
                <button className="inline-flex h-11 w-11 items-center justify-center rounded-r-xl text-[var(--color-ink-muted)] transition-[color,background-color,scale] duration-150 hover:bg-white/80 hover:text-[var(--color-ink)] active:scale-[0.96]" onClick={() => setQty((q) => Math.min(stock || 999, q + 1))} aria-label="Tambah"><Plus size={16} /></button>
              </div>
            </div>
            <div className="pt-6 text-sm">
              {stock > 0 ? <span className="inline-flex items-center gap-2 text-[#2E7D57]"><Check size={16} /> Stok tersedia ({stock})</span> : <span className="text-[var(--color-danger)] font-medium">Stok habis</span>}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button onClick={addToCart} disabled={stock <= 0} aria-live="polite" className="btn btn-primary">
              {added ? <span key="added" className="animate-pop inline-flex items-center gap-2"><Check size={18} /> Ditambahkan ke Keranjang</span> : <><ShoppingBag size={18} /> Tambah ke Keranjang</>}
            </button>
            <button onClick={handleBuyNow} disabled={stock <= 0} className="btn btn-outline">Beli Sekarang</button>
            <button onClick={onToggleWishlist} className={`btn btn-ghost ${wished ? 'text-[var(--color-accent)]' : ''}`}>
              <Heart size={18} fill={wished ? 'currentColor' : 'none'} /> {wished ? 'Di Wishlist' : 'Wishlist'}
            </button>
          </div>

          <div className="glass-subtle mt-8 grid gap-3 rounded-2xl p-5 sm:grid-cols-2">
            <div className="flex gap-3 text-sm text-[var(--color-ink-muted)]"><Shield size={18} className="mt-0.5 shrink-0 text-[var(--color-accent)]" /><span>{product.warranty_info || 'Informasi garansi ditampilkan sesuai data produk.'}</span></div>
            <div className="flex gap-3 text-sm text-[var(--color-ink-muted)]"><Truck size={18} className="mt-0.5 shrink-0 text-[var(--color-accent)]" /><span>Pengiriman dan pelacakan pesanan tersedia setelah checkout.</span></div>
          </div>
        </div>
      </div>

      <div className="mt-14 grid gap-8 lg:grid-cols-[1fr_0.9fr]">
        <div data-reveal>
          <h2 className="heading-3 text-[var(--color-ink)]">Deskripsi Produk</h2>
          <div className="mt-4 whitespace-pre-line body-text">{product.description || product.short_description || 'Deskripsi produk belum ditambahkan.'}</div>
        </div>
        <div data-reveal className="glass-float p-6">
          <h2 className="heading-3 text-[var(--color-ink)]">Spesifikasi</h2>
          <div className="mt-4 space-y-0">
            {structuredSpecs.length ? structuredSpecs.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 border-b border-[var(--color-line-soft)] py-3 text-sm last:border-b-0">
                <span className="text-[var(--color-ink-muted)]">{k}</span>
                <span className="text-right font-medium text-[var(--color-ink)]">{String(v)}</span>
              </div>
            )) : (
              <p className="text-sm text-[var(--color-ink-muted)]">Spesifikasi detail akan ditampilkan di sini.</p>
            )}
            <div className="flex justify-between gap-6 border-t border-[var(--color-line-soft)] py-3 text-sm">
              <span className="text-[var(--color-ink-muted)]">SKU</span><span className="font-medium text-[var(--color-ink)]">{variant?.sku || product.sku || '-'}</span>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <div className="section-head"><div><span className="section-kicker">Terkait</span><h2 className="heading-2 text-[var(--color-ink)]">Produk terkait</h2></div></div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}
    </div>
  )
}
