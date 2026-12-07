import { useEffect, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { listPayments, verifyPayment, getPaymentProofSignedUrl } from '../../services/paymentService'
import { formatCurrency, formatDateTime } from '../../utils/format'
import { PAYMENT_STATUS } from '../../config/constants'
import { useToastStore } from '../../stores/cartStore'
import { useAuthStore } from '../../stores/authStore'

export default function AdminPaymentsPage() {
  const push = useToastStore((s) => s.push)
  const profile = useAuthStore((s) => s.profile)
  const [items, setItems] = useState([])
  const [preview, setPreview] = useState(null)

  const load = async () => {
    const r = await listPayments()
    setItems(r.data || [])
  }
  useEffect(() => { load() }, [])

  const openProof = async (p) => {
    if (!p.proof_url) return
    if (p.proof_url.startsWith('local-demo://')) {
      push({ tone: 'info', message: `Mode demo lokal: file "${p.proof_url.replace('local-demo://', '')}" disimpan sebagai simulasi.` })
      return
    }
    const { url, error } = await getPaymentProofSignedUrl(p.proof_url)
    if (error || !url) {
      push({ tone: 'error', message: error?.message || 'Gagal membuka bukti pembayaran.' })
      return
    }
    setPreview({ orderNumber: p.order?.order_number || p.order_id, url, isPdf: p.proof_url.toLowerCase().endsWith('.pdf') })
  }

  const act = async (p, status) => {
    const note = status === 'rejected'
      ? (window.prompt('Alasan penolakan (wajib jelas):') || 'Bukti pembayaran ditolak.')
      : 'Pembayaran diverifikasi admin.'
    const { error } = await verifyPayment(p.id, { status, note, adminId: profile?.id })
    if (error) { push({ tone: 'error', message: error.message }); return }
    push({ tone: 'success', message: status === 'paid' ? 'Pembayaran dikonfirmasi.' : 'Pembayaran ditolak.' })
    load()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">Pembayaran</h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Verifikasi bukti transfer dari pelanggan dengan signed URL privat.</p>
      </div>

      {preview && (
        <div className="card-surface p-6">
          <div className="flex items-center justify-between gap-4 border-b border-[var(--color-line-soft)] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--color-ink)]">Bukti Pembayaran — {preview.orderNumber}</h2>
              <p className="text-xs text-[var(--color-ink-muted)]">Signed URL aktif selama 5 menit.</p>
            </div>
            <div className="flex items-center gap-2">
              <a href={preview.url} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm"><ExternalLink size={14} /> Buka Tab Baru</a>
              <button onClick={() => setPreview(null)} className="btn btn-ghost btn-sm">Tutup</button>
            </div>
          </div>
          <div className="mt-4 max-h-[500px] overflow-auto rounded-xl border border-[var(--color-line)] bg-[#F7F7F8] p-4 flex justify-center">
            {preview.isPdf ? (
              <iframe src={preview.url} title="Bukti Pembayaran" className="h-[420px] w-full rounded-lg bg-white" />
            ) : (
              <img src={preview.url} alt={`Bukti pembayaran ${preview.orderNumber}`} className="max-h-[440px] w-auto rounded-lg object-contain" />
            )}
          </div>
        </div>
      )}

      <div className="card-surface p-5 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-line)] text-left text-[var(--color-ink-muted)]">
              <th className="py-3 pr-4 font-medium">Order</th>
              <th className="py-3 pr-4 font-medium">Tanggal</th>
              <th className="py-3 pr-4 font-medium">Jumlah</th>
              <th className="py-3 pr-4 font-medium">Status</th>
              <th className="py-3 pr-4 font-medium">Bukti</th>
              <th className="py-3 pr-4 font-medium">Riwayat Verifikasi</th>
              <th className="py-3 font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-line-soft)]">
            {items.map((p) => (
              <tr key={p.id}>
                <td className="py-3 pr-4 font-medium text-[var(--color-ink)]">{p.order?.order_number || p.order_id}</td>
                <td className="py-3 pr-4 text-[var(--color-ink-muted)] whitespace-nowrap">{formatDateTime(p.created_at)}</td>
                <td className="py-3 pr-4 text-[var(--color-ink)]">{formatCurrency(p.amount)}</td>
                <td className="py-3 pr-4">
                  <span className={`badge ${p.status === 'paid' ? 'badge-success' : p.status === 'rejected' ? 'badge-danger' : p.status === 'pending_verification' ? 'badge-warning' : 'badge-muted'}`}>
                    {PAYMENT_STATUS[p.status]?.label || p.status}
                  </span>
                </td>
                <td className="py-3 pr-4 text-[var(--color-ink-muted)]">
                  {p.proof_url ? (
                    <button type="button" onClick={() => openProof(p)} className="text-xs font-semibold text-[var(--color-accent)] hover:underline">
                      Lihat Bukti
                    </button>
                  ) : '-'}
                </td>
                <td className="py-3 pr-4 text-xs text-[var(--color-ink-muted)]">
                  {p.verified_at ? formatDateTime(p.verified_at) : '-'}
                  {p.rejection_reason && <p className="text-[var(--color-danger)] mt-0.5">{p.rejection_reason}</p>}
                </td>
                <td className="py-3">
                  {p.status === 'pending_verification' ? (
                    <div className="flex gap-2">
                      <button onClick={() => act(p, 'paid')} className="btn btn-primary btn-sm">Konfirmasi</button>
                      <button onClick={() => act(p, 'rejected')} className="btn btn-outline btn-sm">Tolak</button>
                    </div>
                  ) : <span className="text-xs text-[var(--color-ink-faint)]">-</span>}
                </td>
              </tr>
            ))}
            {!items.length && <tr><td colSpan="7" className="py-10 text-center text-[var(--color-ink-muted)]">Belum ada data pembayaran.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
