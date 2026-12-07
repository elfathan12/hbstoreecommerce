import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ShoppingCart, Clock, CheckCircle2, Package, AlertCircle, ArrowRight, Layers, Users } from 'lucide-react'
import { listOrders, getAdminDashboardStats } from '../../services/orderService'
import { listPayments } from '../../services/paymentService'
import { listProducts } from '../../services/productService'
import { formatCurrency, formatDateTime } from '../../utils/format'
import { ORDER_STATUS } from '../../config/constants'
import { PageLoading } from '../../components/common/States'
import { isSupabaseConfigured } from '../../config/supabase'

export default function AdminOverviewPage() {
  const [loading, setLoading] = useState(true)
  const [orders, setOrders] = useState([])
  const [payments, setPayments] = useState([])
  const [products, setProducts] = useState([])
  const [stats, setStats] = useState(null)

  useEffect(() => {
    Promise.all([
      listOrders(),
      listPayments(),
      listProducts({ includeInactive: true }),
      getAdminDashboardStats(),
    ]).then(([o, p, pr, st]) => {
      setOrders(o.data || [])
      setPayments(p.data || [])
      setProducts(pr.data || [])
      setStats(st.data || null)
      setLoading(false)
    })
  }, [])

  if (loading) return <PageLoading />

  const pendingPayments = payments.filter((p) => p.status === 'pending_verification')
  const processingOrders = orders.filter((o) => ['confirmed', 'processing'].includes(o.status))
  const lowStock = products.filter((p) => {
    if (p.variants?.length) return p.variants.some((v) => Number(v.stock || 0) <= 3)
    return Number(p.stock || 0) <= 3
  })
  const recent = orders.slice(0, 6)
  const verifiedRevenue = stats?.verified_revenue ?? orders.filter((o) => o.payment_status === 'paid').reduce((s, o) => s + Number(o.total || 0), 0)

  const cards = [
    { label: 'Total Pesanan', value: stats?.total_orders ?? orders.length, icon: ShoppingCart, note: 'Semua pesanan' },
    { label: 'Perlu Verifikasi', value: stats?.pending_payments ?? pendingPayments.length, icon: Clock, note: 'Bukti pembayaran masuk' },
    { label: 'Diproses', value: stats?.processing_orders ?? processingOrders.length, icon: Package, note: 'Perlu dipantau' },
    { label: 'Pendapatan Terverifikasi', value: formatCurrency(verifiedRevenue), icon: CheckCircle2, note: 'Pembayaran lunas' },
  ]

  const subCards = [
    { label: 'Total Produk', value: stats?.total_products ?? products.length, icon: Package, to: '/admin/products' },
    { label: 'Total Kategori', value: stats?.total_categories ?? 0, icon: Layers, to: '/admin/categories' },
    { label: 'Pelanggan Terdaftar', value: stats?.total_users ?? 0, icon: Users, to: '/admin/users' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">Dashboard</h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Ringkasan operasional toko HBSTORE.</p>
        {!isSupabaseConfigured && <div className="mt-4 rounded-xl border border-[#F0E6BF] bg-[#FFFBEB] px-4 py-3 text-sm text-[#7A5B00]">Mode demo lokal aktif (Supabase belum dikonfigurasi). Data disimpan di browser ini untuk preview.</div>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon
          return (
            <div key={c.label} className="card-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-[var(--color-ink-muted)]">{c.label}</p>
                  <p className="mt-3 text-2xl font-bold text-[var(--color-ink)]">{c.value}</p>
                  <p className="mt-2 text-xs text-[var(--color-ink-faint)]">{c.note}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)]"><Icon size={18} /></div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {subCards.map((c) => {
          const Icon = c.icon
          return (
            <Link key={c.label} to={c.to} className="card-surface p-4 flex items-center justify-between gap-3 hover:border-[#CFCFD4] transition">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-bg-soft)] text-[var(--color-ink-muted)]"><Icon size={17} /></div>
                <span className="text-sm font-medium text-[var(--color-ink-muted)]">{c.label}</span>
              </div>
              <span className="text-lg font-bold text-[var(--color-ink)]">{c.value}</span>
            </Link>
          )
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="card-surface p-6">
          <div className="flex items-center justify-between gap-4">
            <div><h2 className="text-lg font-semibold text-[var(--color-ink)]">Pesanan Terbaru</h2><p className="mt-1 text-sm text-[var(--color-ink-muted)]">Pantau pesanan yang baru masuk.</p></div>
            <Link to="/admin/orders" className="text-sm font-semibold text-[var(--color-accent)] inline-flex items-center gap-1">Lihat semua <ArrowRight size={14} /></Link>
          </div>
          {recent.length ? (
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead><tr className="border-b border-[var(--color-line)] text-left text-[var(--color-ink-muted)]"><th className="py-3 pr-4 font-medium">Order</th><th className="py-3 pr-4 font-medium">Tanggal</th><th className="py-3 pr-4 font-medium">Status</th><th className="py-3 font-medium text-right">Total</th></tr></thead>
                <tbody className="divide-y divide-[var(--color-line-soft)]">
                  {recent.map((o) => (
                    <tr key={o.id}>
                      <td className="py-3 pr-4 font-medium text-[var(--color-ink)]">{o.order_number}</td>
                      <td className="py-3 pr-4 text-[var(--color-ink-muted)] whitespace-nowrap">{formatDateTime(o.created_at)}</td>
                      <td className="py-3 pr-4"><span className={`badge ${o.status === 'completed' ? 'badge-success' : o.status === 'cancelled' ? 'badge-danger' : 'badge-warning'}`}>{ORDER_STATUS[o.status]?.label || o.status}</span></td>
                      <td className="py-3 text-right font-medium text-[var(--color-ink)]">{formatCurrency(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="mt-5 rounded-xl border border-dashed border-[#D7D7DB] bg-[var(--color-bg-soft)] p-8 text-center text-sm text-[var(--color-ink-muted)]">Belum ada pesanan.</div>}
        </div>

        <div className="space-y-6">
          <div className="card-surface p-6">
            <h2 className="text-lg font-semibold text-[var(--color-ink)]">Perlu Ditindaklanjuti</h2>
            <div className="mt-4 space-y-3">
              <Link to="/admin/payments" className="flex items-center justify-between gap-4 rounded-xl border border-[var(--color-line)] p-4 hover:bg-[var(--color-bg-soft)]">
                <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FBF5E8] text-[#9A6700]"><Clock size={17} /></div><div><p className="text-sm font-medium text-[var(--color-ink)]">Verifikasi pembayaran</p><p className="text-xs text-[var(--color-ink-muted)]">Bukti transfer menunggu pengecekan</p></div></div>
                <span className="text-sm font-bold text-[var(--color-ink)]">{pendingPayments.length}</span>
              </Link>
              <Link to="/admin/orders" className="flex items-center justify-between gap-4 rounded-xl border border-[var(--color-line)] p-4 hover:bg-[var(--color-bg-soft)]">
                <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)]"><Package size={17} /></div><div><p className="text-sm font-medium text-[var(--color-ink)]">Pesanan perlu diproses</p><p className="text-xs text-[var(--color-ink-muted)]">Pembayaran sudah dikonfirmasi / diproses</p></div></div>
                <span className="text-sm font-bold text-[var(--color-ink)]">{processingOrders.length}</span>
              </Link>
              <Link to="/admin/products" className="flex items-center justify-between gap-4 rounded-xl border border-[var(--color-line)] p-4 hover:bg-[var(--color-bg-soft)]">
                <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FBF0F0] text-[#B94A4A]"><AlertCircle size={17} /></div><div><p className="text-sm font-medium text-[var(--color-ink)]">Stok menipis / habis</p><p className="text-xs text-[var(--color-ink-muted)]">Produk atau varian dengan stok {'<='} 3</p></div></div>
                <span className="text-sm font-bold text-[var(--color-ink)]">{lowStock.length}</span>
              </Link>
            </div>
          </div>
          <div className="card-surface p-6">
            <h2 className="text-lg font-semibold text-[var(--color-ink)]">Catatan Cepat</h2>
            <ul className="mt-4 space-y-3 text-sm leading-7 text-[var(--color-ink-muted)]">
              <li>• Kelola produk, harga, stok, dan promo dari menu admin.</li>
              <li>• Verifikasi pembayaran manual sebelum pesanan diproses.</li>
              <li>• Pastikan pengaturan toko (rekening & metode pengiriman) sudah diisi.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
