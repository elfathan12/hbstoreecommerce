import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Upload } from 'lucide-react'
import { listCategories, upsertCategory, deleteCategory } from '../../services/categoryService'
import { uploadPublicFile, removeStorageFile } from '../../services/storageService'
import { useToastStore } from '../../stores/cartStore'

const empty = { name: '', slug: '', description: '', image_url: '', sort_order: 0, is_active: true }

export default function AdminCategoriesPage() {
  const push = useToastStore((s) => s.push)
  const [items, setItems] = useState([])
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(empty)
  const [show, setShow] = useState(false)
  const [uploading, setUploading] = useState(false)

  const load = async () => {
    const r = await listCategories({ includeInactive: true })
    setItems(r.data || [])
  }
  useEffect(() => { load() }, [])

  const openNew = () => { setEditing(null); setForm(empty); setShow(true) }
  const openEdit = (c) => {
    setEditing(c)
    setForm({ name: c.name || '', slug: c.slug || '', description: c.description || '', image_url: c.image_url || '', sort_order: c.sort_order || 0, is_active: c.is_active !== false })
    setShow(true)
  }

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    const { url, error } = await uploadPublicFile('product-images', 'categories', file)
    setUploading(false)
    if (error || !url) { push({ tone: 'error', message: error?.message || 'Gagal mengunggah gambar.' }); return }
    setForm((f) => ({ ...f, image_url: url }))
    push({ tone: 'success', message: 'Gambar kategori diunggah.' })
  }

  const save = async (e) => {
    e.preventDefault()
    const { error } = await upsertCategory({ ...form, id: editing?.id, sort_order: Number(form.sort_order || 0) })
    if (error) { push({ tone: 'error', message: error.message }); return }
    push({ tone: 'success', message: editing ? 'Kategori diperbarui.' : 'Kategori ditambahkan.' })
    setShow(false)
    setEditing(null)
    load()
  }

  const remove = async (c) => {
    if (!confirm('Hapus kategori ini?')) return
    if (c.image_url) await removeStorageFile('product-images', c.image_url)
    const { error } = await deleteCategory(c.id)
    if (error) { push({ tone: 'error', message: error.message }); return }
    push({ tone: 'success', message: 'Kategori dihapus.' })
    load()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">Kategori</h1><p className="mt-1 text-sm text-[var(--color-ink-muted)]">Atur kategori produk Apple.</p></div>
        <button onClick={openNew} className="btn btn-primary"><Plus size={16} /> Tambah Kategori</button>
      </div>

      {show && (
        <form onSubmit={save} className="card-surface p-6 grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2"><h2 className="text-lg font-semibold text-[var(--color-ink)]">{editing ? 'Edit Kategori' : 'Kategori Baru'}</h2></div>
          <div><label className="field-label">Nama</label><input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
          <div><label className="field-label">Slug</label><input className="input-field" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="otomatis dari nama" /></div>
          <div className="md:col-span-2"><label className="field-label">Deskripsi</label><input className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div>
            <label className="field-label">Gambar Kategori</label>
            <div className="flex gap-2">
              <input className="input-field flex-1" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="/assets/photos/categories/..." />
              <label className="btn btn-outline cursor-pointer shrink-0">
                <Upload size={15} /> {uploading ? '...' : 'Upload'}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleUpload} disabled={uploading} />
              </label>
            </div>
          </div>
          <div><label className="field-label">Urutan</label><input type="number" className="input-field" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[var(--color-accent)]" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Aktif</label>
          <div className="md:col-span-2 flex gap-3"><button className="btn btn-primary" type="submit">Simpan</button><button type="button" className="btn btn-ghost" onClick={() => { setShow(false); setEditing(null) }}>Batal</button></div>
        </form>
      )}

      <div className="card-surface p-5 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead><tr className="border-b border-[var(--color-line)] text-left text-[var(--color-ink-muted)]"><th className="py-3 pr-4 font-medium">Kategori</th><th className="py-3 pr-4 font-medium">Slug</th><th className="py-3 pr-4 font-medium">Urutan</th><th className="py-3 pr-4 font-medium">Status</th><th className="py-3 font-medium">Aksi</th></tr></thead>
          <tbody className="divide-y divide-[var(--color-line-soft)]">
            {items.map((c) => (
              <tr key={c.id}>
                <td className="py-3 pr-4"><div className="flex items-center gap-3"><div className="h-11 w-11 overflow-hidden rounded-lg bg-[#F7F7F8] border border-[var(--color-line)]">{c.image_url && <img src={c.image_url} alt="" className="h-full w-full object-cover" />}</div><div><p className="font-medium text-[var(--color-ink)]">{c.name}</p><p className="text-xs text-[var(--color-ink-muted)] line-clamp-1">{c.description || '-'}</p></div></div></td>
                <td className="py-3 pr-4 text-[var(--color-ink-muted)]">{c.slug}</td>
                <td className="py-3 pr-4 text-[var(--color-ink-muted)]">{c.sort_order}</td>
                <td className="py-3 pr-4"><span className={`badge ${c.is_active ? 'badge-success' : 'badge-muted'}`}>{c.is_active ? 'Aktif' : 'Nonaktif'}</span></td>
                <td className="py-3"><div className="flex gap-2"><button onClick={() => openEdit(c)} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[var(--color-bg-soft)] text-[var(--color-ink-muted)]"><Pencil size={16} /></button><button onClick={() => remove(c)} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#FDF5F5] text-[var(--color-danger)]"><Trash2 size={16} /></button></div></td>
              </tr>
            ))}
            {!items.length && <tr><td colSpan="5" className="py-10 text-center text-[var(--color-ink-muted)]">Belum ada kategori.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
