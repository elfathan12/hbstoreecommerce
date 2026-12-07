import { useRef, useState } from 'react'
import { CreditCard, LoaderCircle } from 'lucide-react'
import { createMidtransTransaction } from '../../services/paymentService'
import { isMidtransConfigured, loadSnapScript } from '../../services/midtrans'
import { useToastStore } from '../../stores/cartStore'

// Pesan dari server/payment gateway bisa memuat istilah teknis (nama provider, sandbox, dsb).
// Untuk tampilan pelanggan, ganti dengan copy yang ramah tanpa mengubah alur pembayaran.
const TECHNICAL_COPY = /midtrans|snap|sandbox|gateway|server key|client key|vite_/i
function customerMessage(message, fallback) {
  if (!message || typeof message !== 'string') return fallback
  return TECHNICAL_COPY.test(message) ? fallback : message
}

export default function MidtransPayButton({ order, onPaid, onPending, className = '', label = 'Bayar Sekarang' }) {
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
          'Gagal menyiapkan pembayaran. Silakan coba lagi.'
        push({ tone: 'error', message: customerMessage(detail, 'Gagal menyiapkan pembayaran. Silakan coba lagi.') })
        setLoading(false)
        return
      }

      const snap = await loadSnapScript()
      setLoading(false)

      snap.pay(data.token, {
        onSuccess: (result) => {
          settledRef.current = true
          push({ tone: 'success', message: 'Pembayaran berhasil. Status pesanan sedang diperbarui otomatis.' })
          onPaid?.(result)
        },
        onPending: (result) => {
          settledRef.current = true
          push({ tone: 'info', message: 'Pembayaran menunggu penyelesaian. Ikuti instruksi pembayaran yang ditampilkan.' })
          onPending?.(result)
        },
        onError: (result) => {
          const detail =
            result?.status_message ||
            result?.error_messages?.join(', ') ||
            'Pembayaran gagal diproses. Silakan coba lagi.'
          push({ tone: 'error', message: customerMessage(detail, 'Pembayaran gagal diproses. Silakan coba lagi.') })
        },
        onClose: () => {
          if (!settledRef.current) {
            push({ tone: 'info', message: 'Jendela pembayaran ditutup. Anda dapat melanjutkan pembayaran nanti.' })
          }
        },
      })
    } catch (e) {
      push({ tone: 'error', message: customerMessage(e?.message, 'Terjadi kesalahan saat membuka halaman pembayaran. Silakan coba lagi.') })
      setLoading(false)
    }
  }

  return (
    <button type="button" onClick={handlePay} disabled={loading} aria-busy={loading} className={`btn btn-accent btn-cta ${className}`.trim()}>
      {loading ? <LoaderCircle size={18} className="animate-spin" /> : <CreditCard size={18} />}
      {loading ? 'Menyiapkan halaman pembayaran...' : label}
    </button>
  )
}
