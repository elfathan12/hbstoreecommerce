import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listOrders } from '../../services/orderService'
import { useAuthStore } from '../../stores/authStore'
import { formatCurrency, formatDate } from '../../utils/format'
import { ORDER_STATUS } from '../../config/constants'
import { PageLoading, EmptyState } from '../../components/common/States'
import { Package } from 'lucide-react'

const filters = [
  { value: '', label: 'Semua' },
  { value: 'awaiting_payment', label: 'Menunggu Pembayaran' },
  { value: 'awaiting_verification', label: 'Verifikasi' },
  { value: 'processing', label: 'Diproses' },
  { value: 'shipped', label: 'Dikirim' },
  { value: 'completed', label: 'Selesai' },
  { value: 'cancelled', label: 'Dibatalkan' },
]

export default function AccountOrdersPage() {
  const profile = useAuthStore((s) => s.profile)
  const [loading, setLoading] = useState(true)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [orders, setOrders] = useState([])
  const [status, setStatus] = useState('')
  useEffect(() => {
    if (!profile?.id) return undefined
    let mounted = true
    setLoading(true)
    listOrders({ userId: profile.id, status: status || undefined }).then((r) => {
      if (!mounted) return
      setOrders(r.data || [])
      setLoading(false)
      setHasLoaded(true)
    })
    return () => { mounted = false }
  }, [profile?.id, status])

  return (
    <div className="space-y-5">
      <div data-reveal className="card-surface p-6">
        <h2 className="text-lg font-semibold text-[var(--color-ink)]">Pesanan Saya</h2>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Lihat riwayat dan status pesanan Anda.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {filters.map((f)=> (
            <button key={f.value} onClick={()=>setStatus(f.value)} className={`chip-interactive rounded-full px-4 py-2 text-sm font-medium ${status===f.value ? 'bg-[var(--color-ink)] text-white border border-transparent shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_12px_-3px_rgba(23,23,23,0.3)]' : 'glass-pill text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'}`}>{f.label}</button>
          ))}
        </div>
      </div>

      {loading && !hasLoaded ? <PageLoading /> : orders.length ? (
        <div className={`space-y-4 transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${loading ? 'opacity-55 pointer-events-none' : 'opacity-100'}`}>
          {orders.map((o)=> (
            <div key={o.id} className="card-surface card-hover p-5">
              <div className="flex flex-col gap-3 border-b border-[var(--color-line-soft)] pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-[var(--color-ink)]">{o.order_number}</p>
                  <p className="mt-1 text-sm text-[var(--color-ink-muted)]">{formatDate(o.created_at)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`badge ${o.status==='completed'?'badge-success':o.status==='cancelled'?'badge-danger':'badge-warning'}`}>{ORDER_STATUS[o.status]?.label || o.status}</span>
                  <span className="font-semibold text-[var(--color-ink)]">{formatCurrency(o.total)}</span>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                {(o.items||[]).slice(0,2).map((item)=>(
                  <div key={item.id} className="flex items-center gap-3 text-sm">
                    <div className="h-12 w-12 overflow-hidden rounded-lg border border-[var(--color-line)] bg-[#F7F7F8]"><img src={item.image_url || '/assets/photos/categories/category-iphone.webp'} alt={item.product_name} className="h-full w-full object-cover"/></div>
                    <div className="min-w-0 flex-1"><p className="font-medium text-[var(--color-ink)] line-clamp-1">{item.product_name}</p><p className="text-[var(--color-ink-muted)]">{item.variant_name ? `${item.variant_name} · ` : ''}Qty {item.quantity}</p></div>
                    <span className="text-[var(--color-ink)]">{formatCurrency(item.line_total)}</span>
                  </div>
                ))}
                {(o.items||[]).length > 2 && <p className="text-xs text-[var(--color-ink-faint)]">+{o.items.length - 2} item lainnya</p>}
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link to={`/account/orders/${o.id}`} className="btn btn-outline btn-sm">Lihat Detail</Link>
                {o.status === 'awaiting_payment' && <Link to={`/payment/${o.id}`} className="btn btn-primary btn-sm">Bayar Sekarang</Link>}
                {['awaiting_verification','confirmed','processing','shipped','completed'].includes(o.status) && <Link to={`/tracking/${o.id}`} className="btn btn-ghost btn-sm">Lacak</Link>}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState icon={Package} title="Belum ada pesanan" description="Riwayat pesanan Anda akan tampil di sini." action={<Link to="/products" className="btn btn-primary">Mulai Belanja</Link>} />
      )}
    </div>
  )
}
