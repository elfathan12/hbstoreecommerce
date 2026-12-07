import { useEffect, useState } from 'react'
import { useSearchParams, Link, useLocation } from 'react-router-dom'
import { Search } from 'lucide-react'
import { listProducts } from '../../services/productService'
import ProductCard from '../../components/product/ProductCard'
import { EmptyState, ProductGridSkeleton } from '../../components/common/States'

export default function SearchPage() {
  const [params, setParams] = useSearchParams()
  const { pathname } = useLocation()
  const q = params.get('q') || ''
  const [term, setTerm] = useState(q)
  const [loading, setLoading] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [results, setResults] = useState([])

  useEffect(() => { setTerm(q) }, [q])
  useEffect(() => {
    if (pathname !== '/search') return undefined
    if (!q.trim()) { setResults([]); setHasSearched(false); return }
    let mounted = true
    setLoading(true)
    listProducts({ search: q.trim() }).then((r) => {
      if (mounted) {
        setResults(r.data || [])
        setLoading(false)
        setHasSearched(true)
      }
    })
    return () => { mounted = false }
  }, [pathname, q])

  const submit = (e) => { e.preventDefault(); const next = new URLSearchParams(params); if (term.trim()) next.set('q', term.trim()); else next.delete('q'); setParams(next) }

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="stagger-appear">
        <span className="section-kicker">Pencarian</span>
        <h1 className="heading-2 text-[var(--color-ink)]">Cari produk Apple</h1>
        <form onSubmit={submit} className="mt-6 max-w-2xl">
          <div className="relative rounded-xl shadow-[var(--shadow-soft)]">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8A8A90]" />
            <input value={term} onChange={(e)=>setTerm(e.target.value)} className="input-field h-12 pl-11 pr-28" placeholder="Cari iPhone, MacBook, AirPods..." />
            <button type="submit" className="absolute right-1.5 top-1/2 -translate-y-1/2 btn btn-primary btn-sm">Cari</button>
          </div>
        </form>
      </div>

      <div className="mt-8">
        {!q.trim() ? (
          <div className="card-surface p-10 text-center text-sm text-[var(--color-ink-muted)] animate-fade-up">Masukkan kata kunci untuk mencari produk berdasarkan nama, kategori, atau deskripsi.</div>
        ) : loading && (!hasSearched || !results.length) ? <ProductGridSkeleton count={4} /> : results.length ? (
          <div className={`transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${loading ? 'opacity-55 pointer-events-none' : 'opacity-100'}`}>
            <p className="mb-5 text-sm text-[var(--color-ink-muted)]">Ditemukan <span className="font-semibold text-[var(--color-ink)]">{results.length}</span> produk untuk "{q}".</p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{results.map((p)=><ProductCard key={p.id} product={p} />)}</div>
          </div>
        ) : (
          <EmptyState title={`Hasil untuk "${q}" tidak ditemukan`} description="Coba kata kunci lain seperti iPhone, iPad, MacBook, Watch, atau AirPods." action={<Link to="/products" className="btn btn-outline">Lihat Semua Produk</Link>} />
        )}
      </div>
    </div>
  )
}
