import { useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { listOrders } from '../../services/orderService'
import { listProducts } from '../../services/productService'
import { exportToCsv } from '../../services/reportService'
import { formatCurrency, formatDateTime, getEffectivePrice } from '../../utils/format'
import { ORDER_STATUS, PAYMENT_STATUS } from '../../config/constants'
import { PageLoading } from '../../components/common/States'

export default function AdminReportsPage() {
  const [loading, setLoading] = useState(true)
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  useEffect(() => {
    Promise.all([listOrders(), listProducts({ includeInactive: true })]).then(([o, p]) => {
      setOrders(o.data || [])
      setProducts(p.data || [])
      setLoading(false)
    })
  }, [])

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const d = o.created_at ? o.created_at.slice(0, 10) : ''
      if (startDate && d < startDate) return false
      if (endDate && d > endDate) return false
      return true
    })
  }, [orders, startDate, endDate])

  const paidOrders = filteredOrders.filter((o) => o.payment_status === 'paid')
  const totalRevenue = paidOrders.reduce((s, o) => s + Number(o.total || 0), 0)
  const totalDiscount = paidOrders.reduce((s, o) => s + Number(o.discount_amount || 0), 0)

  const productSalesMap = useMemo(() => {
    const map = {}
    for (const o of paidOrders) {
      for (const it of o.items || []) {
        if (!map[it.product_id]) map[it.product_id] = { qty: 0, revenue: 0 }
        map[it.product_id].qty += Number(it.quantity || 0)
        map[it.product_id].revenue += Number(it.line_total || 0)
      }
    }
    return map
  }, [paidOrders])

  const downloadOrdersCsv = () => {
    exportToCsv(
      `hbstore-laporan-pesanan-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Nomor Pesanan', 'Tanggal', 'Penerima', 'Status Pesanan', 'Status Pembayaran', 'Subtotal', 'Diskon', 'Ongkir', 'Total'],
      filteredOrders.map((o) => [
        o.order_number,
        formatDateTime(o.created_at),
        o.shipping_address_snapshot?.recipient_name || '-',
        ORDER_STATUS[o.status]?.label || o.status,
        PAYMENT_STATUS[o.payment_status]?.label || o.payment_status,
        o.subtotal,
        o.discount_amount,
        o.shipping_cost,
        o.total,
      ])
    )
  }

  const downloadProductsCsv = () => {
    exportToCsv(
      `hbstore-laporan-produk-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Nama Produk', 'Kategori', 'SKU', 'Harga Efektif', 'Stok', 'Status', 'Terjual (Lunas)', 'Omzet Produk'],
      products.map((p) => {
        const stockTotal = p.variants?.length ? p.variants.reduce((s, v) => s + Number(v.stock || 0), 0) : Number(p.stock || 0)
        const stat = productSalesMap[p.id] || { qty: 0, revenue: 0 }
        return [
          p.name,
          p.category?.name || '-',
          p.sku || '-',
          getEffectivePrice(p),
          stockTotal,
          p.is_active ? 'Aktif' : 'Nonaktif',
          stat.qty,
          stat.revenue,
        ]
      })
    )
  }

  if (loading) return <PageLoading />

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">Laporan</h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Rekap penjualan, pesanan, dan stok produk dalam bentuk tabel & ekspor CSV.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <div>
            <label className="field-label">Dari Tanggal</label>
            <input type="date" className="input-field h-10" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div>
            <label className="field-label">Sampai Tanggal</label>
            <input type="date" className="input-field h-10" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-surface p-5"><p className="text-sm text-[var(--color-ink-muted)]">Total Pesanan (Filter)</p><p className="mt-2 text-2xl font-bold text-[var(--color-ink)]">{filteredOrders.length}</p></div>
        <div className="card-surface p-5"><p className="text-sm text-[var(--color-ink-muted)]">Pesanan Lunas</p><p className="mt-2 text-2xl font-bold text-[var(--color-ink)]">{paidOrders.length}</p></div>
        <div className="card-surface p-5"><p className="text-sm text-[var(--color-ink-muted)]">Pendapatan Lunas</p><p className="mt-2 text-2xl font-bold text-[var(--color-ink)]">{formatCurrency(totalRevenue)}</p></div>
        <div className="card-surface p-5"><p className="text-sm text-[var(--color-ink-muted)]">Total Diskon Voucher</p><p className="mt-2 text-2xl font-bold text-[var(--color-ink)]">{formatCurrency(totalDiscount)}</p></div>
      </div>

      <div className="card-surface p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-ink)]">Laporan Pesanan & Penjualan</h2>
            <p className="text-sm text-[var(--color-ink-muted)]">Menampilkan {filteredOrders.length} transaksi.</p>
          </div>
          <button onClick={downloadOrdersCsv} className="btn btn-outline btn-sm"><Download size={15} /> Ekspor CSV Pesanan</button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b border-[var(--color-line)] text-left text-[var(--color-ink-muted)]"><th className="py-3 pr-4 font-medium">Order</th><th className="py-3 pr-4 font-medium">Tanggal</th><th className="py-3 pr-4 font-medium">Status</th><th className="py-3 pr-4 font-medium">Pembayaran</th><th className="py-3 font-medium text-right">Total</th></tr></thead>
            <tbody className="divide-y divide-[var(--color-line-soft)]">
              {filteredOrders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 pr-4 font-medium text-[var(--color-ink)]">{o.order_number}</td>
                  <td className="py-3 pr-4 text-[var(--color-ink-muted)] whitespace-nowrap">{formatDateTime(o.created_at)}</td>
                  <td className="py-3 pr-4">{ORDER_STATUS[o.status]?.label || o.status}</td>
                  <td className="py-3 pr-4">{PAYMENT_STATUS[o.payment_status]?.label || o.payment_status}</td>
                  <td className="py-3 text-right font-medium text-[var(--color-ink)]">{formatCurrency(o.total)}</td>
                </tr>
              ))}
              {!filteredOrders.length && <tr><td colSpan="5" className="py-8 text-center text-[var(--color-ink-muted)]">Belum ada data pesanan pada rentang ini.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card-surface p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-ink)]">Laporan Produk & Stok</h2>
            <p className="text-sm text-[var(--color-ink-muted)]">Menampilkan {products.length} produk terdaftar.</p>
          </div>
          <button onClick={downloadProductsCsv} className="btn btn-outline btn-sm"><Download size={15} /> Ekspor CSV Produk</button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b border-[var(--color-line)] text-left text-[var(--color-ink-muted)]"><th className="py-3 pr-4 font-medium">Produk</th><th className="py-3 pr-4 font-medium">Kategori</th><th className="py-3 pr-4 font-medium">Stok</th><th className="py-3 pr-4 font-medium">Terjual</th><th className="py-3 font-medium text-right">Omzet</th></tr></thead>
            <tbody className="divide-y divide-[var(--color-line-soft)]">
              {products.map((p) => {
                const stockTotal = p.variants?.length ? p.variants.reduce((s, v) => s + Number(v.stock || 0), 0) : Number(p.stock || 0)
                const stat = productSalesMap[p.id] || { qty: 0, revenue: 0 }
                return (
                  <tr key={p.id}>
                    <td className="py-3 pr-4 font-medium text-[var(--color-ink)]">{p.name}</td>
                    <td className="py-3 pr-4 text-[var(--color-ink-muted)]">{p.category?.name || '-'}</td>
                    <td className="py-3 pr-4 text-[var(--color-ink-muted)]">{stockTotal}</td>
                    <td className="py-3 pr-4 text-[var(--color-ink-muted)]">{stat.qty}</td>
                    <td className="py-3 text-right font-medium text-[var(--color-ink)]">{formatCurrency(stat.revenue)}</td>
                  </tr>
                )
              })}
              {!products.length && <tr><td colSpan="5" className="py-8 text-center text-[var(--color-ink-muted)]">Belum ada produk.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
