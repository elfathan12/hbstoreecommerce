import { useEffect, useState } from 'react'
import { listOrders, updateOrderStatus } from '../../services/orderService'
import { formatCurrency, formatDateTime } from '../../utils/format'
import { ORDER_STATUS } from '../../config/constants'
import { useToastStore } from '../../stores/cartStore'
import { useAuthStore } from '../../stores/authStore'

const statuses = ['awaiting_payment','awaiting_verification','confirmed','processing','shipped','completed','cancelled']

export default function AdminOrdersPage() {
  const push = useToastStore((s)=>s.push)
  const profile = useAuthStore((s)=>s.profile)
  const [orders, setOrders] = useState([])
  const [selected, setSelected] = useState(null)
  const [filter, setFilter] = useState('')
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ status:'', note:'', tracking_number:'', courier:'' })

  const load = async () => { const r = await listOrders({ status: filter || undefined }); setOrders(r.data||[]); if (selected) { const fresh = (r.data||[]).find(o=>o.id===selected.id); if (fresh) setSelected(fresh) } }
  useEffect(()=>{ load() }, [filter])

  const open = (o) => { setSelected(o); setForm({ status:o.status, note:'', tracking_number:o.shipment?.tracking_number||'', courier:o.shipment?.courier||'' }) }
  const save = async () => {
    if (!selected) return
    setSaving(true)
    const { error } = await updateOrderStatus(selected.id, { status: form.status, note: form.note, changed_by: profile?.id, tracking_number: form.tracking_number, courier: form.courier, payment_status: form.status==='confirmed'?'paid':undefined })
    setSaving(false)
    if (error) { push({tone:'error', message:error.message}); return }
    push({tone:'success', message:'Status pesanan diperbarui.'})
    setForm((f)=>({...f, note:''}))
    await load()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">Pesanan</h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Kelola status pesanan dan pengiriman.</p>
      </div>

      <div className="card-surface p-5">
        <div className="flex flex-wrap gap-2">
          <button onClick={()=>setFilter('')} className={`rounded-full px-4 py-2 text-sm font-medium border ${!filter?'bg-[var(--color-ink)] text-white border-[var(--color-ink)]':'border-[var(--color-line)] text-[var(--color-ink-muted)]'}`}>Semua</button>
          {statuses.map(s => <button key={s} onClick={()=>setFilter(s)} className={`rounded-full px-4 py-2 text-sm font-medium border ${filter===s?'bg-[var(--color-ink)] text-white border-[var(--color-ink)]':'border-[var(--color-line)] text-[var(--color-ink-muted)]'}`}>{ORDER_STATUS[s].label}</button>)}
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b border-[var(--color-line)] text-left text-[var(--color-ink-muted)]"><th className="py-3 pr-4 font-medium">Order</th><th className="py-3 pr-4 font-medium">Tanggal</th><th className="py-3 pr-4 font-medium">Pelanggan</th><th className="py-3 pr-4 font-medium">Status</th><th className="py-3 pr-4 font-medium text-right">Total</th><th className="py-3 font-medium">Aksi</th></tr></thead>
            <tbody className="divide-y divide-[var(--color-line-soft)]">
              {orders.map((o)=> (
                <tr key={o.id}>
                  <td className="py-3 pr-4 font-medium text-[var(--color-ink)]">{o.order_number}</td>
                  <td className="py-3 pr-4 text-[var(--color-ink-muted)] whitespace-nowrap">{formatDateTime(o.created_at)}</td>
                  <td className="py-3 pr-4 text-[var(--color-ink-muted)]">{o.shipping_address_snapshot?.recipient_name || o.user_id?.slice(0,8) || '-'}</td>
                  <td className="py-3 pr-4"><span className={`badge ${o.status==='completed'?'badge-success':o.status==='cancelled'?'badge-danger':'badge-warning'}`}>{ORDER_STATUS[o.status]?.label || o.status}</span></td>
                  <td className="py-3 pr-4 text-right font-medium text-[var(--color-ink)]">{formatCurrency(o.total)}</td>
                  <td className="py-3"><button onClick={()=>open(o)} className="text-sm font-semibold text-[var(--color-accent)]">Kelola</button></td>
                </tr>
              ))}
              {!orders.length && <tr><td colSpan="6" className="py-10 text-center text-[var(--color-ink-muted)]">Belum ada pesanan.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="card-surface p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[var(--color-ink)]">Kelola Pesanan {selected.order_number}</h2>
              <p className="mt-1 text-sm text-[var(--color-ink-muted)]">{formatDateTime(selected.created_at)} · {selected.items?.length||0} item</p>
            </div>
            <button onClick={()=>setSelected(null)} className="btn btn-ghost btn-sm">Tutup</button>
          </div>
          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="rounded-xl border border-[var(--color-line)] p-4">
                <p className="text-sm font-semibold text-[var(--color-ink)]">Item</p>
                <div className="mt-3 space-y-2 text-sm">
                  {(selected.items||[]).map((it)=>(<div key={it.id} className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">{it.product_name}{it.variant_name?` (${it.variant_name})`:''} × {it.quantity}</span><span className="text-[var(--color-ink)]">{formatCurrency(it.line_total)}</span></div>))}
                </div>
                <div className="mt-3 border-t border-[var(--color-line-soft)] pt-3 flex justify-between text-sm font-semibold"><span>Total</span><span>{formatCurrency(selected.total)}</span></div>
              </div>
              <div className="rounded-xl border border-[var(--color-line)] p-4 text-sm">
                <p className="font-semibold text-[var(--color-ink)]">Alamat</p>
                <p className="mt-2 text-[var(--color-ink-muted)] leading-7">{selected.shipping_address_snapshot?.recipient_name} · {selected.shipping_address_snapshot?.phone}<br/>{selected.shipping_address_snapshot?.address_line}<br/>{[selected.shipping_address_snapshot?.city, selected.shipping_address_snapshot?.province, selected.shipping_address_snapshot?.postal_code].filter(Boolean).join(', ')}</p>
              </div>
            </div>
            <div className="space-y-4">
              <div><label className="field-label">Status Pesanan</label><select className="input-field" value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{statuses.map(s=><option key={s} value={s}>{ORDER_STATUS[s].label}</option>)}</select></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="field-label">Kurir</label><input className="input-field" value={form.courier} onChange={e=>setForm({...form,courier:e.target.value})} placeholder="JNE / J&T / SiCepat" /></div>
                <div><label className="field-label">Nomor Resi</label><input className="input-field" value={form.tracking_number} onChange={e=>setForm({...form,tracking_number:e.target.value})} placeholder="Resi pengiriman" /></div>
              </div>
              <div><label className="field-label">Catatan Status</label><textarea className="input-field" value={form.note} onChange={e=>setForm({...form,note:e.target.value})} placeholder="Catatan untuk riwayat status (opsional)" /></div>
              <button onClick={save} disabled={saving} className="btn btn-primary">{saving?'Menyimpan...':'Simpan Perubahan'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
