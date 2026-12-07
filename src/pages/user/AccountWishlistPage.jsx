import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Trash2 } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'
import { listWishlist, toggleWishlist } from '../../services/wishlistService'
import { formatCurrency } from '../../utils/format'
import { EmptyState, PageLoading } from '../../components/common/States'
import { useToastStore } from '../../stores/cartStore'

export default function AccountWishlistPage() {
  const profile = useAuthStore((s)=>s.profile)
  const push = useToastStore((s)=>s.push)
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const load = async () => { if(!profile?.id) return; setLoading(true); const r = await listWishlist(profile.id); setItems(r.data||[]); setLoading(false) }
  useEffect(()=>{ load() }, [profile?.id])

  const remove = async (productId) => {
    await toggleWishlist(profile.id, productId)
    push({ tone:'success', message:'Produk dihapus dari wishlist.' })
    load()
  }

  if (loading) return <PageLoading />
  return (
    <div className="space-y-6">
      <div data-reveal className="card-surface p-6">
        <h2 className="text-lg font-semibold text-[var(--color-ink)]">Wishlist</h2>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Simpan produk yang ingin Anda beli nanti.</p>
      </div>
      {items.length ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((w) => {
            const p = w.product
            const price = Number(p.sale_price || p.base_price || 0)
            return (
              <div key={w.id} className="group card-surface card-interactive overflow-hidden">
                <Link to={`/products/${p.slug}`} className="card-media block aspect-[4/4.2] overflow-hidden"><img src={p.main_image_url || p.images?.[0]?.image_url || '/assets/photos/categories/category-iphone.webp'} alt={p.name} className="h-full w-full object-cover"/></Link>
                <div className="p-4 border-t border-white/75 bg-gradient-to-b from-white/45 to-transparent">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-ink-faint)]">{p.category?.name || 'Apple Product'}</p>
                  <Link to={`/products/${p.slug}`} className="mt-2 block text-sm font-semibold text-[var(--color-ink)] line-clamp-2">{p.name}</Link>
                  <p className="mt-3 font-bold text-[var(--color-ink)]">{formatCurrency(price)}</p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <Link to={`/products/${p.slug}`} className="btn btn-outline btn-sm">Lihat Produk</Link>
                    <button onClick={()=>remove(p.id)} className="icon-btn inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-danger)] hover:bg-[#FDF5F5]" aria-label="Hapus"><Trash2 size={16}/></button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <EmptyState icon={Heart} title="Wishlist masih kosong" description="Simpan produk favorit Anda untuk dilihat kembali nanti." action={<Link to="/products" className="btn btn-primary">Jelajahi Produk</Link>} />
      )}
    </div>
  )
}
