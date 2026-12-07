import { useEffect, useState } from 'react'
import { Upload, Plus, Trash2 } from 'lucide-react'
import { useSettingsStore } from '../../stores/settingsStore'
import { useToastStore } from '../../stores/cartStore'
import { uploadPublicFile } from '../../services/storageService'
import { listShippingMethods, upsertShippingMethod, deleteShippingMethod } from '../../services/shippingService'
import { formatCurrency } from '../../utils/format'

const emptyShip = { code: '', name: '', courier: '', eta: '', cost: 0, sort_order: 0, is_active: true }

export default function AdminSettingsPage() {
  const settings = useSettingsStore((s) => s.settings)
  const save = useSettingsStore((s) => s.save)
  const push = useToastStore((s) => s.push)
  const [form, setForm] = useState(settings)
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [shipMethods, setShipMethods] = useState([])
  const [shipForm, setShipForm] = useState(emptyShip)

  useEffect(() => { setForm(settings) }, [settings])

  const loadShipping = async () => {
    const r = await listShippingMethods({ includeInactive: true })
    setShipMethods(r.data || [])
  }
  useEffect(() => { loadShipping() }, [])

  const onSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    const res = await save(form)
    setSaving(false)
    if (!res.ok) { push({ tone: 'error', message: res.error || 'Gagal menyimpan pengaturan.' }); return }
    push({ tone: 'success', message: res.local ? 'Pengaturan disimpan (mode lokal).' : 'Pengaturan disimpan.' })
  }

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploadingLogo(true)
    const { url, error } = await uploadPublicFile('banners', 'branding', file)
    setUploadingLogo(false)
    if (error || !url) { push({ tone: 'error', message: error?.message || 'Gagal upload logo.' }); return }
    setForm((f) => ({ ...f, logo_url: url }))
    push({ tone: 'success', message: 'Logo berhasil diunggah.' })
  }

  const addShipping = async (e) => {
    e.preventDefault()
    if (!shipForm.name.trim()) return
    const { error } = await upsertShippingMethod(shipForm)
    if (error) { push({ tone: 'error', message: error.message }); return }
    push({ tone: 'success', message: 'Metode pengiriman ditambahkan.' })
    setShipForm(emptyShip)
    loadShipping()
  }

  const removeShipping = async (id) => {
    if (!confirm('Hapus metode pengiriman ini?')) return
    const { error } = await deleteShippingMethod(id)
    if (error) { push({ tone: 'error', message: error.message }); return }
    loadShipping()
  }

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">Pengaturan Toko</h1><p className="mt-1 text-sm text-[var(--color-ink-muted)]">Atur identitas toko, logo, kontak, rekening pembayaran, dan metode pengiriman.</p></div>
      <form onSubmit={onSave} className="space-y-6">
        <div className="card-surface p-6 grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2"><h2 className="text-lg font-semibold text-[var(--color-ink)]">Identitas Toko & Logo</h2></div>
          <div><label className="field-label">Nama Toko</label><input className="input-field" value={form.store_name || ''} onChange={(e) => set('store_name', e.target.value)} /></div>
          <div><label className="field-label">Tagline</label><input className="input-field" value={form.store_tagline || ''} onChange={(e) => set('store_tagline', e.target.value)} /></div>
          <div className="md:col-span-2">
            <label className="field-label">Logo Toko (opsional, default logo SVG HBSTORE)</label>
            <div className="flex gap-2">
              <input className="input-field flex-1" value={form.logo_url || ''} onChange={(e) => set('logo_url', e.target.value)} placeholder="/assets/branding/logo-horizontal.svg" />
              <label className="btn btn-outline cursor-pointer shrink-0">
                <Upload size={15} /> {uploadingLogo ? '...' : 'Upload Logo'}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleLogoUpload} disabled={uploadingLogo} />
              </label>
            </div>
          </div>
          <div className="md:col-span-2"><label className="field-label">Deskripsi Toko</label><textarea className="input-field" value={form.store_description || ''} onChange={(e) => set('store_description', e.target.value)} /></div>
          <div><label className="field-label">WhatsApp</label><input className="input-field" value={form.whatsapp || ''} onChange={(e) => set('whatsapp', e.target.value)} placeholder="08xxxxxxxxxx" /></div>
          <div><label className="field-label">Email</label><input className="input-field" value={form.email || ''} onChange={(e) => set('email', e.target.value)} /></div>
          <div className="md:col-span-2"><label className="field-label">Alamat</label><textarea className="input-field" value={form.address || ''} onChange={(e) => set('address', e.target.value)} /></div>
        </div>

        <div className="card-surface p-6 grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2"><h2 className="text-lg font-semibold text-[var(--color-ink)]">Rekening Pembayaran</h2></div>
          <div><label className="field-label">Nama Bank</label><input className="input-field" value={form.bank_name || ''} onChange={(e) => set('bank_name', e.target.value)} /></div>
          <div><label className="field-label">Nomor Rekening</label><input className="input-field" value={form.bank_account_number || ''} onChange={(e) => set('bank_account_number', e.target.value)} /></div>
          <div><label className="field-label">Atas Nama</label><input className="input-field" value={form.bank_account_name || ''} onChange={(e) => set('bank_account_name', e.target.value)} /></div>
          <div className="md:col-span-2"><label className="field-label">Instruksi Pembayaran</label><textarea className="input-field" value={form.payment_instructions || ''} onChange={(e) => set('payment_instructions', e.target.value)} /></div>
        </div>

        <div className="card-surface p-6 grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2"><h2 className="text-lg font-semibold text-[var(--color-ink)]">Pengiriman & Footer</h2></div>
          <div className="md:col-span-2"><label className="field-label">Info Pengiriman</label><textarea className="input-field" value={form.shipping_info || ''} onChange={(e) => set('shipping_info', e.target.value)} /></div>
          <div><label className="field-label">Instagram URL</label><input className="input-field" value={form.instagram_url || ''} onChange={(e) => set('instagram_url', e.target.value)} placeholder="https://www.instagram.com/hbstore.apple/" /></div>
          <div><label className="field-label">TikTok URL</label><input className="input-field" value={form.tiktok_url || ''} onChange={(e) => set('tiktok_url', e.target.value)} /></div>
          <div className="md:col-span-2"><label className="field-label">Teks Footer</label><input className="input-field" value={form.footer_text || ''} onChange={(e) => set('footer_text', e.target.value)} /></div>
        </div>

        <button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</button>
      </form>

      <div className="card-surface p-6 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-[var(--color-ink)]">Metode & Tarif Pengiriman</h2>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Daftar metode pengiriman yang tampil di checkout (divalidasi oleh server).</p>
        </div>
        <div className="space-y-2">
          {shipMethods.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-line)] px-4 py-3 text-sm">
              <div>
                <p className="font-semibold text-[var(--color-ink)]">{m.name} <span className="font-mono text-xs text-[var(--color-ink-faint)]">({m.code})</span></p>
                <p className="text-[var(--color-ink-muted)]">{m.courier || '-'} · {m.eta || '-'} · {Number(m.cost) === 0 ? 'Gratis' : formatCurrency(m.cost)}</p>
              </div>
              <button type="button" onClick={() => removeShipping(m.id)} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-danger)] hover:bg-[#FDF5F5]" aria-label="Hapus"><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
        <form onSubmit={addShipping} className="grid gap-3 md:grid-cols-5">
          <input className="input-field" placeholder="Kode (mis. sameday)" value={shipForm.code} onChange={(e) => setShipForm({ ...shipForm, code: e.target.value })} required />
          <input className="input-field" placeholder="Nama (mis. Same Day)" value={shipForm.name} onChange={(e) => setShipForm({ ...shipForm, name: e.target.value })} required />
          <input className="input-field" placeholder="Kurir (GoSend)" value={shipForm.courier} onChange={(e) => setShipForm({ ...shipForm, courier: e.target.value })} />
          <input className="input-field" placeholder="Estimasi (Hari ini)" value={shipForm.eta} onChange={(e) => setShipForm({ ...shipForm, eta: e.target.value })} />
          <input className="input-field" type="number" min="0" placeholder="Ongkir (Rp)" value={shipForm.cost} onChange={(e) => setShipForm({ ...shipForm, cost: e.target.value })} required />
          <button type="submit" className="btn btn-outline btn-sm md:col-span-5 w-fit"><Plus size={15} /> Tambah Metode Pengiriman</button>
        </form>
      </div>
    </div>
  )
}
