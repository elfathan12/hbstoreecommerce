import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { listPromotions, upsertPromotion, deletePromotion } from '../../services/promoService'
import { useToastStore } from '../../stores/cartStore'

const empty = { name: '', code: '', type: 'percentage', discount_percent: '', discount_amount: '', min_purchase: '', max_uses: '', starts_at: '', ends_at: '', is_active: true, banner_image_url: '', description: '' }

export default function AdminPromotionsPage() {
  const push = useToastStore((s) => s.push)
  const [items, setItems] = useState([])
  const [show, setShow] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(empty)

  const load = async () => {
    const r = await listPromotions({ includeInactive: true })
    setItems(r.data || [])
  }
  useEffect(() => { load() }, [])

  const openNew = () => { setEditing(null); setForm(empty); setShow(true) }
  const openEdit = (p) => {
    setEditing(p)
    setForm({
      name: p.name || '',
      code: p.code || '',
      type: p.type || 'percentage',
      discount_percent: p.discount_percent ?? '',
      discount_amount: p.discount_amount ?? '',
      min_purchase: p.min_purchase ?? '',
      max_uses: p.max_uses ?? '',
      starts_at: p.starts_at ? p.starts_at.slice(0, 10) : '',
      ends_at: p.ends_at ? p.ends_at.slice(0, 10) : '',
      is_active: p.is_active !== false,
      banner_image_url: p.banner_image_url || '',
      description: p.description || '',
    })
    setShow(true)
  }

  const save = async (e) => {
    e.preventDefault()
    const payload = {
      ...form,
      id: editing?.id,
      code: form.code.trim() ? form.code.trim().toUpperCase() : null,
      discount_percent: form.discount_percent === '' ? null : Number(form.discount_percent),
      discount_amount: form.discount_amount === '' ? null : Number(form.discount_amount),
      min_purchase: form.min_purchase === '' ? 0 : Number(form.min_purchase),
      max_uses: form.max_uses === '' ? null : Number(form.max_uses),
      starts_at: form.starts_at || null,
      ends_at: form.ends_at || null,
    }
    const { error } = await upsertPromotion(payload)
    if (error) { push({ tone: 'error', message: error.message }); return }
    push({ tone: 'success', message: 'Promo disimpan.' })
    setShow(false)
    setEditing(null)
    load()
  }

  const remove = async (id) => {
    if (!confirm('Hapus promo ini?')) return
    await deletePromotion(id)
    push({ tone: 'success', message: 'Promo dihapus.' })
    load()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">Promo</h1><p className="mt-1 text-sm text-[var(--color-ink-muted)]">Kelola voucher dan kampanye promosi.</p></div>
        <button onClick={openNew} className="btn btn-primary"><Plus size={16} /> Tambah Promo</button>
      </div>
      {show && (
        <form onSubmit={save} className="card-surface p-6 grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2"><h2 className="text-lg font-semibold">{editing ? 'Edit Promo' : 'Promo Baru'}</h2></div>
          <div><label className="field-label">Nama Promo</label><input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
          <div><label className="field-label">Kode Voucher (opsional)</label><input className="input-field" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="HBSTORE10" /></div>
          <div><label className="field-label">Tipe</label><select className="input-field" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="percentage">Persentase</option><option value="fixed">Nominal</option><option value="banner">Banner saja</option></select></div>
          <div><label className="field-label">Diskon (%)</label><input type="number" min="0" max="100" className="input-field" value={form.discount_percent} onChange={(e) => setForm({ ...form, discount_percent: e.target.value })} /></div>
          <div><label className="field-label">Diskon Nominal (Rp)</label><input type="number" min="0" className="input-field" value={form.discount_amount} onChange={(e) => setForm({ ...form, discount_amount: e.target.value })} /></div>
          <div><label className="field-label">Min. Belanja (Rp)</label><input type="number" min="0" className="input-field" value={form.min_purchase} onChange={(e) => setForm({ ...form, min_purchase: e.target.value })} /></div>
          <div><label className="field-label">Batas Penggunaan (opsional)</label><input type="number" min="1" className="input-field" value={form.max_uses} onChange={(e) => setForm({ ...form, max_uses: e.target.value })} placeholder="Kosongkan = tanpa batas" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="field-label">Mulai</label><input type="date" className="input-field" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} /></div>
            <div><label className="field-label">Selesai</label><input type="date" className="input-field" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} /></div>
          </div>
          <div className="md:col-span-2"><label className="field-label">Deskripsi</label><input className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[var(--color-accent)]" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Aktif</label>
          <div className="md:col-span-2 flex gap-3"><button className="btn btn-primary" type="submit">Simpan</button><button type="button" className="btn btn-ghost" onClick={() => { setShow(false); setEditing(null) }}>Batal</button></div>
        </form>
      )}
      <div className="card-surface p-5 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead><tr className="border-b border-[var(--color-line)] text-left text-[var(--color-ink-muted)]"><th className="py-3 pr-4 font-medium">Nama</th><th className="py-3 pr-4 font-medium">Kode</th><th className="py-3 pr-4 font-medium">Diskon</th><th className="py-3 pr-4 font-medium">Kuota</th><th className="py-3 pr-4 font-medium">Periode</th><th className="py-3 pr-4 font-medium">Status</th><th className="py-3 font-medium">Aksi</th></tr></thead>
          <tbody className="divide-y divide-[var(--color-line-soft)]">
            {items.map((p) => (
              <tr key={p.id}>
                <td className="py-3 pr-4 font-medium text-[var(--color-ink)]">{p.name}</td>
                <td className="py-3 pr-4 text-[var(--color-ink-muted)] font-mono">{p.code || '-'}</td>
                <td className="py-3 pr-4 text-[var(--color-ink-muted)]">{p.discount_percent ? `${p.discount_percent}%` : p.discount_amount ? `Rp ${Number(p.discount_amount).toLocaleString('id-ID')}` : '-'}</td>
                <td className="py-3 pr-4 text-[var(--color-ink-muted)]">{p.used_count || 0}{p.max_uses ? ` / ${p.max_uses}` : ' / ∞'}</td>
                <td className="py-3 pr-4 text-[var(--color-ink-muted)]">{p.starts_at ? new Date(p.starts_at).toLocaleDateString('id-ID') : '-'} - {p.ends_at ? new Date(p.ends_at).toLocaleDateString('id-ID') : '-'}</td>
                <td className="py-3 pr-4"><span className={`badge ${p.is_active ? 'badge-success' : 'badge-muted'}`}>{p.is_active ? 'Aktif' : 'Nonaktif'}</span></td>
                <td className="py-3"><div className="flex gap-2"><button onClick={() => openEdit(p)} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[var(--color-bg-soft)] text-[var(--color-ink-muted)]"><Pencil size={16} /></button><button onClick={() => remove(p.id)} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#FDF5F5] text-[var(--color-danger)]"><Trash2 size={16} /></button></div></td>
              </tr>
            ))}
            {!items.length && <tr><td colSpan="7" className="py-10 text-center text-[var(--color-ink-muted)]">Belum ada promo.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
