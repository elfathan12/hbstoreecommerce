import { useEffect, useState } from 'react'
import { Plus, Trash2, Pencil, Upload } from 'lucide-react'
import { useToastStore } from '../../stores/cartStore'
import { listBanners, upsertBanner, deleteBanner } from '../../services/bannerService'
import { uploadPublicFile, removeStorageFile } from '../../services/storageService'

const empty = { title: '', subtitle: '', image_url: '', mobile_image_url: '', cta_label: 'Belanja Sekarang', cta_link: '/products', sort_order: 0, is_active: true, placement: 'home_hero' }

export default function AdminBannersPage() {
  const push = useToastStore((s) => s.push)
  const [items, setItems] = useState([])
  const [form, setForm] = useState(empty)
  const [editing, setEditing] = useState(null)
  const [show, setShow] = useState(false)
  const [uploading, setUploading] = useState(false)

  const load = async () => {
    const r = await listBanners({ includeInactive: true })
    setItems(r.data || [])
  }
  useEffect(() => { load() }, [])

  const openNew = () => { setEditing(null); setForm(empty); setShow(true) }
  const openEdit = (b) => {
    setEditing(b)
    setForm({
      title: b.title || '',
      subtitle: b.subtitle || '',
      image_url: b.image_url || '',
      mobile_image_url: b.mobile_image_url || '',
      cta_label: b.cta_label || '',
      cta_link: b.cta_link || '',
      sort_order: b.sort_order || 0,
      is_active: b.is_active !== false,
      placement: b.placement || 'home_hero',
    })
    setShow(true)
  }

  const handleUpload = async (field, e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    const { url, error } = await uploadPublicFile('banners', field === 'mobile_image_url' ? 'mobile' : 'desktop', file)
    setUploading(false)
    if (error || !url) { push({ tone: 'error', message: error?.message || 'Gagal upload banner.' }); return }
    setForm((f) => ({ ...f, [field]: url }))
    push({ tone: 'success', message: 'Gambar banner diunggah.' })
  }

  const save = async (e) => {
    e.preventDefault()
    const { error } = await upsertBanner({ ...form, id: editing?.id, sort_order: Number(form.sort_order || 0) })
    if (error) { push({ tone: 'error', message: error.message }); return }
    push({ tone: 'success', message: 'Banner disimpan.' })
    setShow(false)
    setEditing(null)
    load()
  }

  const remove = async (b) => {
    if (!confirm('Hapus banner ini?')) return
    if (b.image_url) await removeStorageFile('banners', b.image_url)
    if (b.mobile_image_url) await removeStorageFile('banners', b.mobile_image_url)
    await deleteBanner(b.id)
    push({ tone: 'success', message: 'Banner dihapus.' })
    load()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">Banner</h1><p className="mt-1 text-sm text-[var(--color-ink-muted)]">Kelola banner hero/promo untuk halaman toko.</p></div>
        <button onClick={openNew} className="btn btn-primary"><Plus size={16} /> Tambah Banner</button>
      </div>
      {show && (
        <form onSubmit={save} className="card-surface p-6 grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2"><h2 className="text-lg font-semibold">{editing ? 'Edit Banner' : 'Banner Baru'}</h2></div>
          <div><label className="field-label">Judul</label><input className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
          <div><label className="field-label">Penempatan</label><select className="input-field" value={form.placement} onChange={(e) => setForm({ ...form, placement: e.target.value })}><option value="home_hero">Home Hero</option><option value="promo">Promo</option><option value="ecosystem">Ecosystem / About</option><option value="contact">Kontak</option><option value="auth">Login / Register</option><option value="category">Kategori</option></select></div>
          <div className="md:col-span-2"><label className="field-label">Subjudul</label><input className="input-field" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} /></div>
          <div>
            <label className="field-label">Gambar Desktop</label>
            <div className="flex gap-2">
              <input className="input-field flex-1" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="/assets/photos/banners/hero-iphone.webp" required />
              <label className="btn btn-outline cursor-pointer shrink-0"><Upload size={15} /> Upload<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => handleUpload('image_url', e)} disabled={uploading} /></label>
            </div>
          </div>
          <div>
            <label className="field-label">Gambar Mobile (opsional)</label>
            <div className="flex gap-2">
              <input className="input-field flex-1" value={form.mobile_image_url} onChange={(e) => setForm({ ...form, mobile_image_url: e.target.value })} />
              <label className="btn btn-outline cursor-pointer shrink-0"><Upload size={15} /> Upload<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => handleUpload('mobile_image_url', e)} disabled={uploading} /></label>
            </div>
          </div>
          <div><label className="field-label">Label Tombol</label><input className="input-field" value={form.cta_label} onChange={(e) => setForm({ ...form, cta_label: e.target.value })} /></div>
          <div><label className="field-label">Link Tombol</label><input className="input-field" value={form.cta_link} onChange={(e) => setForm({ ...form, cta_link: e.target.value })} /></div>
          <div><label className="field-label">Urutan</label><input type="number" className="input-field" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} /></div>
          <label className="flex items-center gap-2 text-sm mt-7"><input type="checkbox" className="h-4 w-4 accent-[var(--color-accent)]" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Aktif</label>
          <div className="md:col-span-2 flex gap-3"><button className="btn btn-primary" type="submit">Simpan</button><button type="button" className="btn btn-ghost" onClick={() => { setShow(false); setEditing(null) }}>Batal</button></div>
        </form>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        {items.map((b) => (
          <div key={b.id} className="card-surface overflow-hidden">
            <div className="aspect-[16/7] bg-[#F7F7F8]">{b.image_url ? <img src={b.image_url} alt={b.title} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-sm text-[var(--color-ink-muted)]">Belum ada gambar</div>}</div>
            <div className="p-4 flex items-start justify-between gap-4">
              <div><p className="text-xs text-[var(--color-ink-faint)] uppercase tracking-[0.08em] font-semibold">{b.placement}</p><h3 className="mt-1 font-semibold text-[var(--color-ink)]">{b.title}</h3><p className="mt-1 text-sm text-[var(--color-ink-muted)]">{b.subtitle || '-'}</p></div>
              <div className="flex gap-1"><button onClick={() => openEdit(b)} className="h-9 w-9 inline-flex items-center justify-center rounded-full hover:bg-[var(--color-bg-soft)]"><Pencil size={16} /></button><button onClick={() => remove(b)} className="h-9 w-9 inline-flex items-center justify-center rounded-full hover:bg-[#FDF5F5] text-[var(--color-danger)]"><Trash2 size={16} /></button></div>
            </div>
          </div>
        ))}
        {!items.length && <div className="card-surface p-10 text-center text-sm text-[var(--color-ink-muted)] md:col-span-2">Belum ada banner. Anda bisa mengunggah atau memakai aset bawaan di <code>/assets/photos/banners/</code>.</div>}
      </div>
    </div>
  )
}
