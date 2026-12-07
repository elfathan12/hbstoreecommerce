import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { CheckCircle2, ArrowRight } from 'lucide-react'
import { getOrderById } from '../../services/orderService'
import { formatCurrency } from '../../utils/format'
import { PageLoading } from '../../components/common/States'
import MidtransPayButton from '../../components/payment/MidtransPayButton'
import { ORDER_STATUS } from '../../config/constants'

export default function OrderSuccessPage() {
  const { orderId } = useParams()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    getOrderById(orderId).then((r) => {
      setOrder(r.data)
      setLoading(false)
    })
  }, [orderId])

  const reloadOrder = () => getOrderById(orderId).then((r) => setOrder(r.data))
  const refreshAfterPayment = () => {
    reloadOrder()
    setTimeout(reloadOrder, 2500)
    setTimeout(reloadOrder, 6000)
  }

  if (loading) return <PageLoading />

  return (
    <div className="container-page py-12 sm:py-16">
      <div className="mx-auto max-w-2xl glass-float p-8 sm:p-10 text-center animate-fade-up">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)] animate-pop"><CheckCircle2 size={30} /></div>
        <span className="section-kicker mt-6">Pesanan Dibuat</span>
        <h1 className="heading-2 text-[var(--color-ink)]">Pesanan berhasil dibuat!</h1>
        <p className="mt-3 body-text">Selesaikan pembayaran online agar pesanan Anda dapat segera diproses. Tersedia QRIS, Virtual Account, E-Wallet, dan Kartu.</p>

        {order && (
          <div className="glass-subtle mt-8 rounded-2xl p-5 text-left space-y-3 text-sm">
            <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Nomor Pesanan</span><span className="font-semibold text-[var(--color-ink)]">{order.order_number}</span></div>
            <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Subtotal</span><span>{formatCurrency(order.subtotal)}</span></div>
            {Number(order.discount_amount || 0) > 0 && (
              <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Diskon Voucher</span><span className="text-[var(--color-accent)]">- {formatCurrency(order.discount_amount)}</span></div>
            )}
            <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Pengiriman ({order.shipping_method || '-'})</span><span>{Number(order.shipping_cost) === 0 ? 'Gratis' : formatCurrency(order.shipping_cost)}</span></div>
            <div className="flex justify-between gap-4 border-t border-[var(--color-line)] pt-3"><span className="font-semibold text-[var(--color-ink)]">Total Bayar</span><span className="font-bold text-[var(--color-ink)]">{formatCurrency(order.total)}</span></div>
            <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Status</span><span className="font-semibold text-[var(--color-accent)]">{ORDER_STATUS[order.status]?.label || order.status}</span></div>
          </div>
        )}

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          {order?.status === 'awaiting_payment' ? (
            <>
              <MidtransPayButton order={order} onPaid={refreshAfterPayment} onPending={refreshAfterPayment} />
              <Link to={order ? `/account/orders/${order.id}` : '/account/orders'} className="btn btn-outline">Lihat Detail Pesanan</Link>
            </>
          ) : (
            <Link to={order ? `/tracking/${order.id}` : '/account/orders'} className="btn btn-primary">Lacak Pesanan</Link>
          )}
          <Link to="/" className="btn btn-outline">Kembali ke Beranda <ArrowRight size={16} /></Link>
        </div>
      </div>
    </div>
  )
}
