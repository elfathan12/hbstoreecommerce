import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { CheckCircle2, Package, ArrowRight } from 'lucide-react'
import { getOrderById } from '../../services/orderService'
import { formatCurrency, formatDateTime } from '../../utils/format'
import { PageLoading } from '../../components/common/States'
import { ORDER_STATUS, PAYMENT_STATUS } from '../../config/constants'

export default function PaymentSuccessPage() {
  const { orderId } = useParams()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getOrderById(orderId).then((r) => {
      setOrder(r.data)
      setLoading(false)
    })
  }, [orderId])

  if (loading) return <PageLoading />

  const addr = order?.shipping_address_snapshot || {}
  const isPaid = order?.payment_status === 'paid'

  return (
    <div className="container-page py-12 sm:py-16">
      <div className="mx-auto max-w-3xl glass-float p-6 sm:p-10 animate-fade-up">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#ECF7F1] text-[#2E8B57] animate-pop">
            <CheckCircle2 size={30} />
          </div>
          <span className="section-kicker mt-6">{isPaid ? 'Pembayaran Terverifikasi' : 'Verifikasi Pembayaran Otomatis'}</span>
          <h1 className="heading-2 text-[var(--color-ink)]">
            {isPaid ? 'Pembayaran Berhasil!' : 'Pembayaran Sedang Diverifikasi'}
          </h1>
          <p className="mt-3 body-text">
            {isPaid
              ? 'Terima kasih. Pembayaran pesanan Anda telah terverifikasi dan pesanan sedang diproses.'
              : 'Terima kasih. Status pembayaran pesanan Anda sedang diverifikasi secara otomatis oleh sistem.'}
          </p>
        </div>

        {order && (
          <div className="glass-subtle mt-8 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-accent)]">Rincian Transaksi</p>
                <p className="mt-1 text-lg font-bold text-[var(--color-ink)]">{order.order_number}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className={`badge ${isPaid ? 'badge-success' : 'badge-warning'}`}>
                  {PAYMENT_STATUS[order.payment_status]?.label || order.payment_status}
                </span>
                <span className="badge badge-muted">{ORDER_STATUS[order.status]?.label || order.status}</span>
              </div>
            </div>

            <div className="mt-5 grid gap-6 md:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-semibold text-[var(--color-ink)]">{(order.items || []).length} Produk</p>
                  <div className="mt-3 space-y-3">
                    {(order.items || []).map((item) => (
                      <div key={item.id} className="flex items-center gap-3 text-sm">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[var(--color-line)] bg-white">
                          <img src={item.image_url || '/assets/photos/categories/category-iphone.webp'} alt={item.product_name} className="h-full w-full object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-[var(--color-ink)] line-clamp-1">{item.product_name}</p>
                          <p className="text-xs text-[var(--color-ink-muted)]">{item.variant_name ? `${item.variant_name} · ` : ''}Qty {item.quantity}</p>
                        </div>
                        <span className="font-medium text-[var(--color-ink)]">{formatCurrency(item.line_total)}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="border-t border-[var(--color-line)] pt-4 text-sm text-[var(--color-ink-muted)]">
                  <p className="font-semibold text-[var(--color-ink)]">Penerima: {addr.recipient_name || '-'}</p>
                  <p className="mt-1">{addr.address_line || '-'}</p>
                  <p>{[addr.city, addr.province, addr.postal_code].filter(Boolean).join(', ')}</p>
                  {addr.phone && <p className="mt-1">Telp: {addr.phone}</p>}
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <p className="font-semibold text-[var(--color-ink)]">Rincian Pembayaran</p>
                <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Subtotal</span><span>{formatCurrency(order.subtotal)}</span></div>
                {Number(order.discount_amount || 0) > 0 && (
                  <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Voucher ({order.voucher_code})</span><span className="text-[var(--color-accent)]">- {formatCurrency(order.discount_amount)}</span></div>
                )}
                <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Pengiriman ({order.shipping_method || '-'})</span><span>{Number(order.shipping_cost) === 0 ? 'Gratis' : formatCurrency(order.shipping_cost)}</span></div>
                <div className="flex justify-between gap-4 border-t border-[var(--color-line)] pt-3 text-base font-bold text-[var(--color-ink)]">
                  <span>Total</span><span>{formatCurrency(order.total)}</span>
                </div>
                <p className="pt-2 text-xs text-[var(--color-ink-faint)]">
                  Metode: Pembayaran Online Aman · Waktu: {formatDateTime(order.payment?.paid_at || order.updated_at)}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to={order ? `/tracking/${order.id}` : '/account/orders'} className="btn btn-primary"><Package size={18} /> Lacak Pesanan</Link>
          <Link to="/" className="btn btn-outline">Kembali ke Beranda <ArrowRight size={16} /></Link>
        </div>
      </div>
    </div>
  )
}
