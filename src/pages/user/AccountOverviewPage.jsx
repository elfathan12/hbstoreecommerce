import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Package, Clock, CheckCircle2, MapPin } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'
import { listOrders } from '../../services/orderService'
import { listAddresses } from '../../services/addressService'
import { formatCurrency, formatDate } from '../../utils/format'
import { ORDER_STATUS } from '../../config/constants'

export default function AccountOverviewPage() {
  const profile = useAuthStore((s) => s.profile)
  const [orders, setOrders] = useState([])
  const [addressCount, setAddressCount] = useState(0)
  useEffect(() => {
    if (!profile?.id) return
    listOrders({ userId: profile.id }).then((r)=>setOrders((r.data||[]).slice(0,4)))
    listAddresses(profile.id).then((r)=>setAddressCount((r.data||[]).length))
  }, [profile?.id])

  const stats = [
    { label: 'Total Pesanan', value: orders.length, icon: Package },
    { label: 'Perlu Dibayar/Verifikasi', value: orders.filter((o)=>['awaiting_payment','awaiting_verification'].includes(o.status)).length, icon: Clock },
    { label: 'Selesai', value: orders.filter((o)=>o.status==='completed').length, icon: CheckCircle2 },
    { label: 'Alamat Tersimpan', value: addressCount, icon: MapPin },
  ]

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s)=>{ const Icon=s.icon; return (
          <div key={s.label} className="card-surface card-hover p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-[var(--color-ink-muted)]">{s.label}</p>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)]"><Icon size={17}/></div>
            </div>
            <p className="mt-4 text-2xl font-bold text-[var(--color-ink)]">{s.value}</p>
          </div>
        )})}
      </div>

      <div data-reveal className="card-surface p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-ink)]">Pesanan Terbaru</h2>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Ringkasan pesanan terakhir Anda.</p>
          </div>
          <Link to="/account/orders" className="text-sm font-semibold text-[var(--color-accent)]">Lihat semua</Link>
        </div>
        {orders.length ? (
          <div className="mt-5 divide-y divide-[var(--color-line-soft)]">
            {orders.map((o)=> (
              <div key={o.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-[var(--color-ink)]">{o.order_number}</p>
                  <p className="mt-1 text-sm text-[var(--color-ink-muted)]">{formatDate(o.created_at)} · {o.items?.length || 0} item</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`badge ${o.status==='completed'?'badge-success':o.status==='cancelled'?'badge-danger':'badge-warning'}`}>{ORDER_STATUS[o.status]?.label || o.status}</span>
                  <span className="text-sm font-semibold text-[var(--color-ink)]">{formatCurrency(o.total)}</span>
                  <Link to={`/account/orders/${o.id}`} className="text-sm font-semibold text-[var(--color-accent)]">Detail</Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-[#D7D7DB] bg-[var(--color-bg-soft)] p-8 text-center">
            <p className="text-sm font-medium text-[var(--color-ink)]">Belum ada pesanan</p>
            <p className="mt-2 text-sm text-[var(--color-ink-muted)]">Pesanan Anda akan muncul di sini setelah checkout.</p>
            <Link to="/products" className="btn btn-primary btn-sm mt-4">Mulai Belanja</Link>
          </div>
        )}
      </div>
    </div>
  )
}
