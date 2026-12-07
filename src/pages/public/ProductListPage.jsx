import { useEffect, useMemo, useState } from 'react'
import { useSearchParams, Link, useLocation } from 'react-router-dom'
import { SlidersHorizontal, X } from 'lucide-react'
import { listProducts } from '../../services/productService'
import { listCategories } from '../../services/categoryService'
import { getEffectivePrice } from '../../utils/format'
import ProductCard from '../../components/product/ProductCard'
import { PageLoading, EmptyState, ProductGridSkeleton } from '../../components/common/States'
import { usePresence, prefersReducedMotion } from '../../hooks/useMotion'

const sorts = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'price_asc', label: 'Harga Terendah' },
  { value: 'price_desc', label: 'Harga Tertinggi' },
  { value: 'name_asc', label: 'Nama A-Z' },
]

export default function ProductListPage() {
  const [params, setParams] = useSearchParams()
  const { pathname } = useLocation()
  const [loading, setLoading] = useState(true)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [filtersOpen, setFiltersOpen] = useState(false)
  const filterDrawer = usePresence(filtersOpen, 300)

  useEffect(() => {
    if (!filtersOpen) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setFiltersOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [filtersOpen])

  const category = params.get('category') || ''
  const sort = params.get('sort') || 'newest'
  const q = params.get('q') || ''
  const min = params.get('min') || ''
  const max = params.get('max') || ''
  const condition = params.get('condition') || ''
  const featured = params.get('featured') === '1'

  useEffect(() => { listCategories().then((r) => setCategories(r.data || [])) }, [])

  useEffect(() => {
    if (pathname !== '/products') return undefined
    let mounted = true
    setLoading(true)
    listProducts({ categorySlug: category || undefined, search: q || undefined, sort, featured }).then((r) => {
      if (!mounted) return
      let data = r.data || []
      if (min) data = data.filter((p) => getEffectivePrice(p) >= Number(min))
      if (max) data = data.filter((p) => getEffectivePrice(p) <= Number(max))
      if (condition) data = data.filter((p) => String(p.condition || '').toLowerCase().includes(condition.toLowerCase()))
      setProducts(data)
      setLoading(false)
      setHasLoaded(true)
    })
    return () => { mounted = false }
  }, [pathname, category, sort, q, min, max, condition, featured])

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
    if (window.scrollY > 240) {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    }
  }

  const activeCategoryName = useMemo(() => categories.find((c) => c.slug === category)?.name, [categories, category])

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mb-8 flex flex-col gap-4 border-b border-[var(--color-line)] pb-6 md:flex-row md:items-end md:justify-between">
        <div className="stagger-appear">
          <span className="section-kicker">Katalog</span>
          <h1 className="heading-2 text-[var(--color-ink)]">{activeCategoryName || 'Semua Produk Apple'}</h1>
          <p className="mt-2 body-text">Temukan perangkat Apple yang sesuai kebutuhan Anda.</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn btn-outline btn-sm lg:hidden" onClick={() => setFiltersOpen((v) => !v)} aria-expanded={filtersOpen}><SlidersHorizontal size={16} /> Filter</button>
          <select value={sort} onChange={(e) => setParam('sort', e.target.value)} className="input-field h-10 w-auto min-w-[180px]">
            {sorts.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {filterDrawer.mounted && (
        <div onClick={() => setFiltersOpen(false)} data-state={filterDrawer.closing ? 'closing' : 'open'} className="backdrop-glass fixed inset-0 z-40 lg:hidden" aria-hidden="true" />
      )}

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside data-state={filterDrawer.closing ? 'closing' : 'open'} className={`${filterDrawer.mounted ? 'block filter-drawer-sheet max-lg:fixed max-lg:inset-x-4 max-lg:top-20 max-lg:z-50 max-lg:max-h-[calc(100vh-6rem)] max-lg:overflow-y-auto rounded-2xl' : 'hidden'} lg:block`}>
          <div className="glass-float p-5 sticky top-24 space-y-6">
            <div className="flex items-center justify-between border-b border-[var(--color-line-soft)] pb-3 lg:hidden">
              <p className="text-sm font-semibold text-[var(--color-ink)]">Filter Produk</p>
              <button type="button" onClick={() => setFiltersOpen(false)} className="icon-btn inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-white/80 hover:text-[var(--color-ink)]" aria-label="Tutup filter"><X size={16} /></button>
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--color-ink)]">Kategori</p>
              <div className="mt-3 space-y-2">
                <button onClick={() => setParam('category', '')} className={`chip-interactive block w-full rounded-lg px-3 py-2 text-left text-sm ${!category ? 'glass-chip-active font-semibold' : 'text-[var(--color-ink-muted)] hover:bg-white/70 hover:text-[var(--color-ink)]'}`}>Semua Kategori</button>
                {categories.map((c) => (
                  <button key={c.id} onClick={() => setParam('category', c.slug)} className={`chip-interactive block w-full rounded-lg px-3 py-2 text-left text-sm ${category === c.slug ? 'glass-chip-active font-semibold' : 'text-[var(--color-ink-muted)] hover:bg-white/70 hover:text-[var(--color-ink)]'}`}>{c.name}</button>
                ))}
              </div>
            </div>
            <div className="border-t border-[var(--color-line-soft)] pt-5">
              <p className="text-sm font-semibold text-[var(--color-ink)]">Kondisi</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {[{ v: '', l: 'Semua' }, { v: 'baru', l: 'Baru' }, { v: 'second', l: 'Second' }].map((c) => (
                  <button key={c.l} onClick={() => setParam('condition', c.v)} className={`chip-interactive rounded-full px-3 py-1.5 text-xs font-medium ${condition === c.v ? 'glass-chip-active' : 'glass-pill text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'}`}>{c.l}</button>
                ))}
              </div>
            </div>
            <div className="border-t border-[var(--color-line-soft)] pt-5">
              <p className="text-sm font-semibold text-[var(--color-ink)]">Rentang Harga</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <input className="input-field" placeholder="Min" inputMode="numeric" value={min} onChange={(e) => setParam('min', e.target.value.replace(/\D/g, ''))} />
                <input className="input-field" placeholder="Max" inputMode="numeric" value={max} onChange={(e) => setParam('max', e.target.value.replace(/\D/g, ''))} />
              </div>
            </div>
            <div className="border-t border-[var(--color-line-soft)] pt-5">
              <label className="flex items-center gap-3 text-sm text-[var(--color-ink-muted)]">
                <input type="checkbox" checked={featured} onChange={(e) => setParam('featured', e.target.checked ? '1' : '')} className="h-4 w-4 accent-[var(--color-accent)]" />
                Produk unggulan saja
              </label>
            </div>
            {(category || min || max || condition || featured || q) && <button onClick={() => setParams({})} className="btn btn-ghost btn-sm w-full">Reset filter</button>}
          </div>
        </aside>

        <div>
          {q && <p className="mb-4 text-sm text-[var(--color-ink-muted)]">Menampilkan hasil untuk: <span className="font-semibold text-[var(--color-ink)]">{q}</span></p>}
          {loading && !hasLoaded ? <ProductGridSkeleton count={6} className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" /> : products.length ? (
            <div className={`grid gap-5 sm:grid-cols-2 xl:grid-cols-3 transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${loading ? 'opacity-55 pointer-events-none' : 'opacity-100'}`}>
              {products.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          ) : (
            <EmptyState title="Produk tidak ditemukan" description="Coba ubah filter, kategori, atau kata kunci pencarian. Admin juga dapat menambahkan produk dari dashboard." action={<Link to="/products" className="btn btn-outline">Lihat semua produk</Link>} />
          )}
        </div>
      </div>
    </div>
  )
}
