import { useRef, useState } from 'react'
import { CreditCard } from 'lucide-react'
import { createMidtransTransaction } from '../../services/paymentService'
import { isMidtransConfigured, loadSnapScript } from '../../services/midtrans'
import { useToastStore } from '../../stores/cartStore'

export default function MidtransPayButton({ order, onPaid, onPending, className = '', label = 'Bayar Sekarang (Midtrans)' }) {
  const push = useToastStore((s) => s.push)
  const [loading, setLoading] = useState(false)
  const settledRef = useRef(false)

  const payable =
    order && order.status === 'awaiting_payment' && !['paid', 'refunded', 'cancelled'].includes(order.payment_status)

  if (!isMidtransConfigured || !payable) return null

  const handlePay = async () => {
    settledRef.current = false
    setLoading(true)
    try {
      const { data, error } = await createMidtransTransaction(order.id)
      if (error || !data?.token) {
        const detail =
          error?.message ||
          (typeof data?.error === 'string' ? data.error : null) ||
          'Gagal membuat transaksi Midtrans.'
        push({ tone: 'error', message: detail })
        setLoading(false)
        return
      }

      const snap = await loadSnapScript()
      setLoading(false)

      snap.pay(data.token, {
        onSuccess: (result) => {
          settledRef.current = true
          push({ tone: 'success', message: 'Pembayaran Midtrans berhasil. Status pesanan sedang diperbarui.' })
          onPaid?.(result)
        },
        onPending: (result) => {
          settledRef.current = true
          push({ tone: 'info', message: 'Pembayaran menunggu penyelesaian. Selesaikan sesuai instruksi Midtrans.' })
          onPending?.(result)
        },
        onError: (result) => {
          const detail =
            result?.status_message ||
            result?.error_messages?.join(', ') ||
            'Pembayaran Midtrans gagal. Silakan coba lagi.'
          push({ tone: 'error', message: detail })
        },
        onClose: () => {
          if (!settledRef.current) {
            push({ tone: 'info', message: 'Jendela pembayaran ditutup. Anda dapat melanjutkan pembayaran nanti.' })
          }
        },
      })
    } catch (e) {
      push({ tone: 'error', message: e?.message || 'Terjadi kesalahan saat membuka pembayaran Midtrans.' })
      setLoading(false)
    }
  }

  return (
    <button type="button" onClick={handlePay} disabled={loading} className={`btn btn-accent ${className}`.trim()}>
      <CreditCard size={18} />
      {loading ? 'Membuka Pembayaran...' : label}
    </button>
  )
}
