import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Package, CreditCard, BadgeCheck, Truck, CheckCircle2, Clock } from 'lucide-react'
import { getOrderById } from '../../services/orderService'
import { formatCurrency, formatDateTime } from '../../utils/format'
import { PageLoading } from '../../components/common/States'
import { ORDER_STATUS, PAYMENT_STATUS } from '../../config/constants'

const steps = [
  { key: 'awaiting_payment', label: 'Pesanan Dibuat', icon: Package },
  { key: 'awaiting_verification', label: 'Verifikasi Pembayaran Otomatis', icon: CreditCard },
  { key: 'confirmed', label: 'Pembayaran Dikonfirmasi', icon: BadgeCheck },
  { key: 'processing', label: 'Pesanan Diproses', icon: Clock },
  { key: 'shipped', label: 'Pesanan Dikirim', icon: Truck },
  { key: 'completed', label: 'Selesai', icon: CheckCircle2 },
]
const orderRank = { awaiting_payment: 0, awaiting_verification: 1, confirmed: 2, processing: 3, shipped: 4, completed: 5, cancelled: -1 }

export default function TrackingPage() {
  const { orderId } = useParams()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { getOrderById(orderId).then((r)=>{ setOrder(r.data); setLoading(false) }) }, [orderId])
  if (loading) return <PageLoading />
  if (!order) return <div className="container-page py-10"><div className="card-surface p-8 text-center">Pesanan tidak ditemukan.</div></div>

  const rank = orderRank[order.status] ?? 0
  const cancelled = order.status === 'cancelled'

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-4xl">
        <span className="section-kicker">Lacak Pesanan</span>
        <h1 className="heading-2 text-[var(--color-ink)]">Status Pesanan</h1>
        <p className="mt-2 body-text">Nomor pesanan: <span className="font-semibold text-[var(--color-ink)]">{order.order_number}</span></p>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_0.9fr]">
          <div data-reveal className="glass-card p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-[var(--color-ink)]">Timeline</h2>
              <span className={`badge ${cancelled ? 'badge-danger' : order.status === 'completed' ? 'badge-success' : 'badge-warning'}`}>{ORDER_STATUS[order.status]?.label || order.status}</span>
            </div>
            {cancelled ? (
              <div className="mt-6 rounded-xl bg-[#FDF5F5] border border-[#F2DCDC] p-4 text-sm text-[#A94444]">Pesanan ini dibatalkan. {order.cancel_reason ? `Alasan: ${order.cancel_reason}` : ''}</div>
            ) : (
              <div className="mt-6 space-y-0">
                {steps.map((step, idx) => {
                  const Icon = step.icon
                  const done = rank >= idx
                  const current = rank === idx
                  return (
                    <div key={step.key} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className={`flex h-10 w-10 items-center justify-center rounded-full border transition-shadow duration-300 ${done ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]' : 'border-[var(--color-line)] bg-white text-[#A0A0A6]'} ${current ? 'ring-4 ring-[rgba(91,60,196,0.12)]' : ''}`}>
                          <Icon size={18} />
                        </div>
                        {idx < steps.length - 1 && <div className={`w-px flex-1 min-h-[28px] ${rank > idx ? 'bg-[var(--color-accent)]' : 'bg-[var(--color-line)]'}`} />}
                      </div>
                      <div className="pb-7 pt-2">
                        <p className={`text-sm font-semibold ${done ? 'text-[var(--color-ink)]' : 'text-[#8A8A90]'}`}>{step.label}</p>
                        {current && <p className="mt-1 text-xs text-[var(--color-accent)]">Status saat ini</p>}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {order.shipment?.tracking_number && (
              <div className="glass-subtle mt-2 rounded-xl p-4 text-sm">
                <p className="text-[var(--color-ink-muted)]">Nomor Resi</p>
                <p className="mt-1 font-semibold text-[var(--color-ink)]">{order.shipment.courier || 'Kurir'} — {order.shipment.tracking_number}</p>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div data-reveal className="glass-card p-6">
              <h2 className="text-lg font-semibold text-[var(--color-ink)]">Ringkasan</h2>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Tanggal</span><span className="text-[var(--color-ink)]">{formatDateTime(order.created_at)}</span></div>
                <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Total</span><span className="font-semibold text-[var(--color-ink)]">{formatCurrency(order.total)}</span></div>
                <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Pembayaran</span><span className="text-[var(--color-ink)]">{PAYMENT_STATUS[order.payment_status]?.label || order.payment_status}</span></div>
              </div>
            </div>
            <div data-reveal className="glass-card p-6">
              <h2 className="text-lg font-semibold text-[var(--color-ink)]">Item</h2>
              <div className="mt-4 space-y-3">
                {(order.items || []).map((item) => (
                  <div key={item.id} className="flex justify-between gap-4 text-sm">
                    <span className="text-[var(--color-ink-muted)]">{item.product_name}{item.variant_name ? ` (${item.variant_name})` : ''} × {item.quantity}</span>
                    <span className="font-medium text-[var(--color-ink)]">{formatCurrency(item.line_total)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex gap-3">
                <Link to={`/account/orders/${order.id}`} className="btn btn-outline btn-sm">Detail Pesanan</Link>
                <Link to="/account/orders" className="btn btn-ghost btn-sm">Semua Pesanan</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
