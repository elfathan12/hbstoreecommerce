import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getOrderById } from '../../services/orderService'
import { formatCurrency, formatDateTime } from '../../utils/format'
import { ORDER_STATUS, PAYMENT_STATUS } from '../../config/constants'
import { PageLoading } from '../../components/common/States'
import MidtransPayButton from '../../components/payment/MidtransPayButton'

export default function AccountOrderDetailPage() {
  const { orderId } = useParams()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(()=>{ getOrderById(orderId).then((r)=>{ setOrder(r.data); setLoading(false) }) }, [orderId])

  const reloadOrder = () => getOrderById(orderId).then((r) => setOrder(r.data))
  const refreshAfterPayment = () => {
    reloadOrder()
    setTimeout(reloadOrder, 2500)
    setTimeout(reloadOrder, 6000)
  }

  if (loading) return <PageLoading />
  if (!order) return <div className="card-surface p-8">Pesanan tidak ditemukan.</div>
  const addr = order.shipping_address_snapshot || {}

  return (
    <div className="space-y-6">
      <div data-reveal className="card-surface p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm text-[var(--color-ink-muted)]">Detail Pesanan</p>
            <h2 className="mt-1 text-xl font-bold text-[var(--color-ink)]">{order.order_number}</h2>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">{formatDateTime(order.created_at)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className={`badge ${order.status==='completed'?'badge-success':order.status==='cancelled'?'badge-danger':'badge-warning'}`}>{ORDER_STATUS[order.status]?.label || order.status}</span>
            <span className={`badge ${order.payment_status==='paid'?'badge-success':order.payment_status==='rejected'?'badge-danger':'badge-muted'}`}>{PAYMENT_STATUS[order.payment_status]?.label || order.payment_status}</span>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <MidtransPayButton order={order} onPaid={refreshAfterPayment} onPending={refreshAfterPayment} className="btn-sm" label="Lanjutkan Pembayaran" />
          <Link to={`/tracking/${order.id}`} className="btn btn-outline btn-sm">Lacak Pesanan</Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
        <div data-reveal className="card-surface p-6">
          <h3 className="text-base font-semibold text-[var(--color-ink)]">Item Pesanan</h3>
          <div className="mt-4 divide-y divide-[var(--color-line-soft)]">
            {(order.items||[]).map((item)=>(
              <div key={item.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                <div className="h-16 w-16 overflow-hidden rounded-xl border border-[var(--color-line)] bg-[#F7F7F8]"><img src={item.image_url || '/assets/photos/categories/category-iphone.webp'} alt={item.product_name} className="h-full w-full object-cover"/></div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--color-ink)]">{item.product_name}</p>
                  <p className="mt-1 text-xs text-[var(--color-ink-muted)]">{item.variant_name || 'Varian standar'} · Qty {item.quantity}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-semibold text-[var(--color-ink)]">{formatCurrency(item.line_total)}</p>
                  <p className="mt-1 text-[var(--color-ink-muted)]">{formatCurrency(item.unit_price)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div data-reveal className="card-surface p-6">
            <h3 className="text-base font-semibold text-[var(--color-ink)]">Ringkasan Pembayaran</h3>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-[var(--color-ink-muted)]">Subtotal</span><span>{formatCurrency(order.subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-[var(--color-ink-muted)]">Pengiriman</span><span>{formatCurrency(order.shipping_cost)}</span></div>
              <div className="flex justify-between"><span className="text-[var(--color-ink-muted)]">Diskon</span><span>{order.discount_amount ? `- ${formatCurrency(order.discount_amount)}` : '-'}</span></div>
              <div className="flex justify-between border-t border-[var(--color-line)] pt-3 font-semibold text-[var(--color-ink)]"><span>Total</span><span>{formatCurrency(order.total)}</span></div>
            </div>
          </div>
          <div data-reveal className="card-surface p-6">
            <h3 className="text-base font-semibold text-[var(--color-ink)]">Alamat Pengiriman</h3>
            <div className="mt-4 text-sm leading-7 text-[var(--color-ink-muted)]">
              <p className="font-medium text-[var(--color-ink)]">{addr.recipient_name || '-'} {addr.phone ? `· ${addr.phone}` : ''}</p>
              <p>{addr.address_line || '-'}</p>
              <p>{[addr.city, addr.province, addr.postal_code].filter(Boolean).join(', ')}</p>
              <p className="mt-3"><span className="text-[var(--color-ink-faint)]">Metode:</span> {order.shipping_method || '-'}</p>
              {order.notes && <p className="mt-2"><span className="text-[var(--color-ink-faint)]">Catatan:</span> {order.notes}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
