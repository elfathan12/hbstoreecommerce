import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Search, Upload } from 'lucide-react'
import { listProducts, upsertProduct, deleteProduct } from '../../services/productService'
import { listCategories } from '../../services/categoryService'
import { upsertVariant, deleteVariant, upsertProductImage, deleteProductImage } from '../../services/productAdminService'
import { uploadPublicFile, removeStorageFile } from '../../services/storageService'
import { formatCurrency } from '../../utils/format'
import { useToastStore } from '../../stores/cartStore'

const empty = {
  name: '',
  slug: '',
  category_id: '',
  brand: 'Apple',
  model: '',
  condition: '',
  battery_health: '',
  storage_capacity: '',
  color: '',
  short_description: '',
  description: '',
  base_price: '',
  sale_price: '',
  sku: '',
  stock: 0,
  is_active: true,
  is_featured: false,
  is_new: false,
  warranty_info: '',
  main_image_url: '',
  specifications: '',
}

const emptyVariant = {
  variant_name: '',
  color: '',
  storage_capacity: '',
  condition: '',
  battery_health: '',
  price: '',
  sale_price: '',
  stock: 0,
  sku: '',
  is_active: true,
}

export default function AdminProductsPage() {
  const push = useToastStore((s) => s.push)
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [q, setQ] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [uploadingMain, setUploadingMain] = useState(false)
  const [uploadingGallery, setUploadingGallery] = useState(false)
  const [galleryUrl, setGalleryUrl] = useState('')
  const [variantForm, setVariantForm] = useState(emptyVariant)

  const load = async () => {
    const [p, c] = await Promise.all([listProducts({ includeInactive: true, sort: 'newest' }), listCategories({ includeInactive: true })])
    setProducts(p.data || [])
    setCategories(c.data || [])
  }
  useEffect(() => { load() }, [])

  const refreshEditing = async (id) => {
    const res = await listProducts({ includeInactive: true })
    setProducts(res.data || [])
    const fresh = (res.data || []).find((p) => p.id === id)
    if (fresh) setEditing(fresh)
  }

  const openNew = () => {
    setEditing(null)
    setForm(empty)
    setShowForm(true)
  }

  const openEdit = (p) => {
    setEditing(p)
    setForm({
      name: p.name || '',
      slug: p.slug || '',
      category_id: p.category_id || '',
      brand: p.brand || 'Apple',
      model: p.model || '',
      condition: p.condition || '',
      battery_health: p.battery_health ?? '',
      storage_capacity: p.storage_capacity || '',
      color: p.color || '',
      short_description: p.short_description || '',
      description: p.description || '',
      base_price: p.base_price ?? '',
      sale_price: p.sale_price ?? '',
      sku: p.sku || '',
      stock: p.stock ?? 0,
      is_active: !!p.is_active,
      is_featured: !!p.is_featured,
      is_new: !!p.is_new,
      warranty_info: p.warranty_info || '',
      main_image_url: p.main_image_url || '',
      specifications: p.specifications && Object.keys(p.specifications).length ? JSON.stringify(p.specifications, null, 2) : '',
    })
    setShowForm(true)
  }

  const handleMainImageUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploadingMain(true)
    const { url, error } = await uploadPublicFile('product-images', 'main', file)
    setUploadingMain(false)
    if (error || !url) {
      push({ tone: 'error', message: error?.message || 'Gagal mengunggah gambar.' })
      return
    }
    setForm((f) => ({ ...f, main_image_url: url }))
    push({ tone: 'success', message: 'Foto utama berhasil diunggah ke Storage.' })
  }

  const handleGalleryUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !editing?.id) return
    setUploadingGallery(true)
    const { url, error } = await uploadPublicFile('product-images', `gallery/${editing.id}`, file)
    if (error || !url) {
      setUploadingGallery(false)
      push({ tone: 'error', message: error?.message || 'Gagal mengunggah foto galeri.' })
      return
    }
    const { error: dbErr } = await upsertProductImage({
      product_id: editing.id,
      image_url: url,
      sort_order: (editing.images || []).length,
      alt_text: editing.name,
    })
    setUploadingGallery(false)
    if (dbErr) { push({ tone: 'error', message: dbErr.message }); return }
    push({ tone: 'success', message: 'Foto galeri ditambahkan.' })
    refreshEditing(editing.id)
  }

  const addGalleryByUrl = async () => {
    if (!editing?.id || !galleryUrl.trim()) return
    const { error } = await upsertProductImage({
      product_id: editing.id,
      image_url: galleryUrl.trim(),
      sort_order: (editing.images || []).length,
      alt_text: editing.name,
    })
    if (error) { push({ tone: 'error', message: error.message }); return }
    setGalleryUrl('')
    push({ tone: 'success', message: 'Foto galeri ditambahkan.' })
    refreshEditing(editing.id)
  }

  const removeGalleryImage = async (img) => {
    if (!confirm('Hapus foto galeri ini?')) return
    await removeStorageFile('product-images', img.image_url)
    await deleteProductImage(img.id)
    push({ tone: 'success', message: 'Foto galeri dihapus.' })
    refreshEditing(editing.id)
  }

  const onSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    let specs = {}
    if (form.specifications && form.specifications.trim()) {
      try {
        specs = JSON.parse(form.specifications)
      } catch {
        push({ tone: 'error', message: 'Format spesifikasi harus JSON valid. Contoh: {"Chip":"A17 Pro"}' })
        setSaving(false)
        return
      }
    }
    const payload = {
      ...form,
      id: editing?.id,
      base_price: Number(form.base_price || 0),
      sale_price: form.sale_price === '' ? null : Number(form.sale_price),
      battery_health: form.battery_health === '' ? null : Number(form.battery_health),
      stock: Number(form.stock || 0),
      specifications: specs,
    }
    const { data, error } = await upsertProduct(payload)
    setSaving(false)
    if (error) { push({ tone: 'error', message: error.message }); return }
    push({ tone: 'success', message: editing ? 'Produk diperbarui.' : 'Produk ditambahkan.' })
    setEditing(data)
    setShowForm(true)
    load()
  }

  const onDelete = async (p) => {
    if (!confirm('Hapus produk ini?')) return
    if (p.main_image_url) await removeStorageFile('product-images', p.main_image_url)
    for (const img of p.images || []) await removeStorageFile('product-images', img.image_url)
    const { error } = await deleteProduct(p.id)
    if (error) { push({ tone: 'error', message: error.message }); return }
    push({ tone: 'success', message: 'Produk dihapus.' })
    if (editing?.id === p.id) { setShowForm(false); setEditing(null) }
    load()
  }

  const saveVariant = async (e) => {
    e.preventDefault()
    if (!editing?.id) { push({ tone: 'error', message: 'Simpan produk dulu sebelum menambah varian.' }); return }
    if (!variantForm.variant_name.trim()) { push({ tone: 'error', message: 'Nama varian wajib diisi.' }); return }
    const { error } = await upsertVariant({ ...variantForm, product_id: editing.id })
    if (error) { push({ tone: 'error', message: error.message }); return }
    push({ tone: 'success', message: 'Varian ditambahkan.' })
    setVariantForm(emptyVariant)
    refreshEditing(editing.id)
  }

  const removeVariant = async (id) => {
    if (!confirm('Hapus varian ini?')) return
    await deleteVariant(id)
    refreshEditing(editing.id)
  }

  const filtered = products.filter((p) => [p.name, p.sku, p.model, p.category?.name].join(' ').toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">Produk</h1><p className="mt-1 text-sm text-[var(--color-ink-muted)]">Kelola katalog produk Apple HBSTORE.</p></div>
        <button onClick={openNew} className="btn btn-primary"><Plus size={16} /> Tambah Produk</button>
      </div>

      {showForm && (
        <form onSubmit={onSave} className="card-surface p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-[var(--color-ink)]">{editing ? 'Edit Produk' : 'Produk Baru'}</h2>
            <button type="button" onClick={() => { setShowForm(false); setEditing(null) }} className="btn btn-ghost btn-sm">Tutup</button>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div className="xl:col-span-2"><label className="field-label">Nama Produk</label><input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div><label className="field-label">Slug</label><input className="input-field" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="otomatis dari nama" /></div>
            <div><label className="field-label">Kategori</label><select className="input-field" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}><option value="">Pilih kategori</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="field-label">Model (opsional)</label><input className="input-field" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="mis. iPhone 15 Pro" /></div>
            <div><label className="field-label">Kondisi</label><input className="input-field" value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} placeholder="Baru / Second Grade A" /></div>
            <div><label className="field-label">Storage (opsional)</label><input className="input-field" value={form.storage_capacity} onChange={(e) => setForm({ ...form, storage_capacity: e.target.value })} placeholder="128GB / 256GB" /></div>
            <div><label className="field-label">Warna (opsional)</label><input className="input-field" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} placeholder="Space Black / Titanium" /></div>
            <div><label className="field-label">Battery Health % (jika bekas)</label><input type="number" min="0" max="100" className="input-field" value={form.battery_health} onChange={(e) => setForm({ ...form, battery_health: e.target.value })} placeholder="0-100" /></div>
            <div><label className="field-label">SKU</label><input className="input-field" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></div>
            <div><label className="field-label">Stok (produk tanpa varian)</label><input type="number" min="0" className="input-field" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></div>
            <div><label className="field-label">Harga (Rp)</label><input type="number" min="0" className="input-field" value={form.base_price} onChange={(e) => setForm({ ...form, base_price: e.target.value })} required /></div>
            <div><label className="field-label">Harga Promo (opsional)</label><input type="number" min="0" className="input-field" value={form.sale_price} onChange={(e) => setForm({ ...form, sale_price: e.target.value })} /></div>
            <div className="md:col-span-2">
              <label className="field-label">Foto Utama Produk</label>
              <div className="flex flex-wrap gap-2">
                <input className="input-field flex-1" value={form.main_image_url} onChange={(e) => setForm({ ...form, main_image_url: e.target.value })} placeholder="/assets/photos/... atau URL Storage" />
                <label className="btn btn-outline cursor-pointer shrink-0">
                  <Upload size={16} /> {uploadingMain ? 'Mengunggah...' : 'Upload Foto'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleMainImageUpload} disabled={uploadingMain} />
                </label>
              </div>
            </div>
            <div className="md:col-span-2 xl:col-span-3"><label className="field-label">Deskripsi Singkat</label><input className="input-field" value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} /></div>
            <div className="md:col-span-2 xl:col-span-3"><label className="field-label">Deskripsi Lengkap</label><textarea className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="md:col-span-2 xl:col-span-3"><label className="field-label">Spesifikasi Tambahan (JSON)</label><textarea className="input-field font-mono text-xs" rows={4} value={form.specifications} onChange={(e) => setForm({ ...form, specifications: e.target.value })} placeholder='{"Chip":"Apple M3","Layar":"14.2 inci Liquid Retina XDR"}' /></div>
            <div><label className="field-label">Info Garansi</label><input className="input-field" value={form.warranty_info} onChange={(e) => setForm({ ...form, warranty_info: e.target.value })} placeholder="Garansi resmi 1 tahun" /></div>
            <div className="flex flex-wrap gap-5 items-end">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[var(--color-accent)]" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Aktif</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[var(--color-accent)]" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />Unggulan</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[var(--color-accent)]" checked={form.is_new} onChange={(e) => setForm({ ...form, is_new: e.target.checked })} />Baru</label>
            </div>
          </div>
          <div className="flex gap-3"><button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Menyimpan...' : 'Simpan Produk'}</button><button type="button" onClick={() => { setShowForm(false); setEditing(null) }} className="btn btn-ghost">Batal</button></div>

          {editing?.id && (
            <>
              <div className="border-t border-[var(--color-line)] pt-5">
                <h3 className="text-base font-semibold text-[var(--color-ink)]">Galeri Foto Tambahan</h3>
                <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Upload beberapa foto sudut perangkat ke Supabase Storage atau tempel URL.</p>
                <div className="mt-4 grid gap-3 grid-cols-2 sm:grid-cols-4 md:grid-cols-6">
                  {(editing.images || []).map((img) => (
                    <div key={img.id} className="relative overflow-hidden rounded-xl border border-[var(--color-line)] bg-[#F7F7F8] aspect-square group">
                      <img src={img.image_url} alt={img.alt_text || editing.name} className="h-full w-full object-cover" />
                      <button type="button" onClick={() => removeGalleryImage(img)} className="absolute right-1.5 top-1.5 h-7 w-7 rounded-full bg-white/90 text-[var(--color-danger)] flex items-center justify-center shadow-sm" aria-label="Hapus foto"><Trash2 size={14} /></button>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <label className="btn btn-outline btn-sm cursor-pointer">
                    <Upload size={15} /> {uploadingGallery ? 'Mengunggah...' : 'Upload Foto Galeri'}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleGalleryUpload} disabled={uploadingGallery} />
                  </label>
                  <input className="input-field h-10 flex-1 min-w-[200px]" placeholder="Atau tempel URL foto galeri" value={galleryUrl} onChange={(e) => setGalleryUrl(e.target.value)} />
                  <button type="button" onClick={addGalleryByUrl} className="btn btn-outline btn-sm">Tambah URL</button>
                </div>
              </div>

              <div className="border-t border-[var(--color-line)] pt-5">
                <h3 className="text-base font-semibold text-[var(--color-ink)]">Varian Produk</h3>
                <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Gunakan varian untuk perbedaan warna, kapasitas storage, kondisi, harga, dan stok.</p>
                <div className="mt-4 space-y-2">
                  {(editing.variants || []).map((v) => (
                    <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-line)] px-4 py-3 text-sm">
                      <div>
                        <p className="font-medium text-[var(--color-ink)]">{v.variant_name}</p>
                        <p className="text-[var(--color-ink-muted)]">
                          {formatCurrency(v.sale_price || v.price)} · Stok {v.stock}
                          {v.color ? ` · ${v.color}` : ''}{v.storage_capacity ? ` · ${v.storage_capacity}` : ''}
                          {v.condition ? ` · ${v.condition}` : ''}{v.battery_health ? ` · BH ${v.battery_health}%` : ''}
                          {v.sku ? ` · ${v.sku}` : ''}
                        </p>
                      </div>
                      <button type="button" onClick={() => removeVariant(v.id)} className="text-[var(--color-danger)] text-sm font-medium">Hapus</button>
                    </div>
                  ))}
                </div>
                <div className="mt-4 grid gap-3 md:grid-cols-4">
                  <input className="input-field md:col-span-2" placeholder="Nama varian (mis. 256GB Space Black)" value={variantForm.variant_name} onChange={(e) => setVariantForm({ ...variantForm, variant_name: e.target.value })} />
                  <input className="input-field" placeholder="Warna" value={variantForm.color} onChange={(e) => setVariantForm({ ...variantForm, color: e.target.value })} />
                  <input className="input-field" placeholder="Storage (256GB)" value={variantForm.storage_capacity} onChange={(e) => setVariantForm({ ...variantForm, storage_capacity: e.target.value })} />
                  <input className="input-field" type="number" min="0" placeholder="Harga (Rp)" value={variantForm.price} onChange={(e) => setVariantForm({ ...variantForm, price: e.target.value })} />
                  <input className="input-field" type="number" min="0" placeholder="Harga Promo" value={variantForm.sale_price} onChange={(e) => setVariantForm({ ...variantForm, sale_price: e.target.value })} />
                  <input className="input-field" type="number" min="0" placeholder="Stok" value={variantForm.stock} onChange={(e) => setVariantForm({ ...variantForm, stock: e.target.value })} />
                  <input className="input-field" placeholder="SKU Varian" value={variantForm.sku} onChange={(e) => setVariantForm({ ...variantForm, sku: e.target.value })} />
                </div>
                <button type="button" onClick={saveVariant} className="btn btn-outline btn-sm mt-3">Tambah Varian</button>
              </div>
            </>
          )}
        </form>
      )}

      <div className="card-surface p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[var(--color-ink-muted)]">{filtered.length} produk</p>
          <div className="relative w-full sm:max-w-xs"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A8A90]" /><input className="input-field pl-9" placeholder="Cari produk..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b border-[var(--color-line)] text-left text-[var(--color-ink-muted)]"><th className="py-3 pr-4 font-medium">Produk</th><th className="py-3 pr-4 font-medium">Kategori</th><th className="py-3 pr-4 font-medium">Harga</th><th className="py-3 pr-4 font-medium">Stok</th><th className="py-3 pr-4 font-medium">Status</th><th className="py-3 font-medium">Aksi</th></tr></thead>
            <tbody className="divide-y divide-[var(--color-line-soft)]">
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4"><div className="flex items-center gap-3"><div className="h-11 w-11 overflow-hidden rounded-lg border border-[var(--color-line)] bg-[#F7F7F8]"><img src={p.main_image_url || p.images?.[0]?.image_url || '/assets/photos/categories/category-iphone.webp'} alt="" className="h-full w-full object-cover" /></div><div><p className="font-medium text-[var(--color-ink)] line-clamp-1">{p.name}</p><p className="text-xs text-[var(--color-ink-faint)]">{p.sku || '-'}</p></div></div></td>
                  <td className="py-3 pr-4 text-[var(--color-ink-muted)]">{p.category?.name || '-'}</td>
                  <td className="py-3 pr-4 text-[var(--color-ink)]">{formatCurrency(p.sale_price || p.base_price)}</td>
                  <td className="py-3 pr-4 text-[var(--color-ink-muted)]">{p.variants?.length ? `${p.variants.length} varian` : p.stock}</td>
                  <td className="py-3 pr-4"><span className={`badge ${p.is_active ? 'badge-success' : 'badge-muted'}`}>{p.is_active ? 'Aktif' : 'Nonaktif'}</span></td>
                  <td className="py-3"><div className="flex gap-2"><button onClick={() => openEdit(p)} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[var(--color-bg-soft)] text-[var(--color-ink-muted)]" aria-label="Edit"><Pencil size={16} /></button><button onClick={() => onDelete(p)} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#FDF5F5] text-[var(--color-danger)]" aria-label="Hapus"><Trash2 size={16} /></button></div></td>
                </tr>
              ))}
              {!filtered.length && <tr><td colSpan="6" className="py-10 text-center text-[var(--color-ink-muted)]">Belum ada produk.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
