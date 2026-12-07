import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { getOrderById } from '../../services/orderService'
import { formatCurrency } from '../../utils/format'
import { PageLoading } from '../../components/common/States'
import MidtransPayButton from '../../components/payment/MidtransPayButton'
import { isMidtransConfigured } from '../../services/midtrans'
import { ORDER_STATUS, PAYMENT_STATUS } from '../../config/constants'

export default function PaymentPage() {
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
  if (!order) {
    return (
      <div className="container-page py-10">
        <div className="card-surface p-8 text-center">
          Pesanan tidak ditemukan. <Link to="/account/orders" className="text-[var(--color-accent)] font-semibold">Lihat pesanan</Link>
        </div>
      </div>
    )
  }

  const isPaid = order.payment_status === 'paid'
  const isRejected = order.payment_status === 'rejected'
  const payable = order.status === 'awaiting_payment' && !['paid', 'refunded', 'cancelled'].includes(order.payment_status)

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-2xl">
        <div className="text-center stagger-appear">
          <span className="badge badge-glass mb-3"><ShieldCheck size={13} className="text-[var(--color-accent)]" /> Pembayaran Online Aman</span>
          <span className="section-kicker">Pembayaran</span>
          <h1 className="heading-2 text-[var(--color-ink)]">Selesaikan Pembayaran</h1>
          <p className="mt-2 body-text">Pembayaran online aman dengan verifikasi otomatis. Tersedia QRIS, Virtual Account, E-Wallet, dan Kartu.</p>
        </div>

        <div className="glass-float mt-8 p-6 sm:p-8 animate-fade-up">
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] pb-4">
              <div>
                <p className="text-[var(--color-ink-muted)]">Nomor Pesanan</p>
                <p className="mt-1 text-lg font-bold text-[var(--color-ink)]">{order.order_number}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className={`badge ${order.status === 'completed' ? 'badge-success' : order.status === 'cancelled' ? 'badge-danger' : 'badge-warning'}`}>
                  {ORDER_STATUS[order.status]?.label || order.status}
                </span>
                <span className={`badge ${isPaid ? 'badge-success' : isRejected || order.payment_status === 'cancelled' ? 'badge-danger' : 'badge-muted'}`}>
                  {PAYMENT_STATUS[order.payment_status]?.label || order.payment_status}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-[var(--color-ink-muted)]">Total Tagihan</span>
              <span className="text-xl font-bold text-[var(--color-ink)]">{formatCurrency(order.total)}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[var(--color-ink-muted)]">Metode Pembayaran</span>
              <span className="text-right font-semibold text-[var(--color-ink)]">Pembayaran Instan (QRIS, VA, E-Wallet &amp; Kartu)</span>
            </div>
          </div>

          {isRejected && !isPaid && (
            <div className="mt-5 rounded-xl border border-[#F2DCDC] bg-[#FDF5F5] p-4 text-sm text-[#A94444]">
              Pembayaran sebelumnya ditolak atau dibatalkan. Silakan lanjutkan pembayaran kembali.
            </div>
          )}

          <div className="mt-6 border-t border-[var(--color-line)] pt-6">
            {isPaid ? (
              <div className="rounded-xl border border-[#CDE9D8] bg-[#ECF7F1] p-4 text-center text-sm font-medium text-[#257A4A]">
                Pembayaran sudah berhasil. Pesanan Anda sedang diproses.
              </div>
            ) : !isMidtransConfigured ? (
              <div className="rounded-xl border border-[#F0E6BF] bg-[#FFFBEB] p-4 text-center text-sm text-[#7A5B00]">
                Pembayaran online belum tersedia saat ini. Silakan hubungi admin HBSTORE.
              </div>
            ) : payable ? (
              <>
                <MidtransPayButton order={order} onPaid={refreshAfterPayment} onPending={refreshAfterPayment} className="w-full" />
                <p className="mt-3 text-center text-xs leading-6 text-[var(--color-ink-faint)]">
                  Halaman pembayaran aman akan terbuka. Status pesanan diverifikasi dan diperbarui otomatis setelah pembayaran berhasil.
                </p>
              </>
            ) : (
              <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-bg-soft)] p-4 text-center text-sm text-[var(--color-ink-muted)]">
                Pesanan ini tidak dapat dibayar lagi. <Link to={`/account/orders/${order.id}`} className="font-semibold text-[var(--color-accent)]">Lihat detail pesanan</Link>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link to={`/account/orders/${order.id}`} className="btn btn-ghost btn-sm">Lihat Detail Pesanan</Link>
        </div>
      </div>
    </div>
  )
}
