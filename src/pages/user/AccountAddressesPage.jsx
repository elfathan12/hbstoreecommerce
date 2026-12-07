import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Pencil, Trash2, MapPin } from 'lucide-react'
import { addressSchema } from '../../schemas'
import { listAddresses, upsertAddress, deleteAddress } from '../../services/addressService'
import { useAuthStore } from '../../stores/authStore'
import { useToastStore } from '../../stores/cartStore'
import { EmptyState } from '../../components/common/States'
import { usePresence } from '../../hooks/useMotion'

const empty = { label:'Rumah', recipient_name:'', phone:'', address_line:'', city:'', province:'', postal_code:'', is_default:false }

export default function AccountAddressesPage() {
  const profile = useAuthStore((s)=>s.profile)
  const push = useToastStore((s)=>s.push)
  const [addresses, setAddresses] = useState([])
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const formPanel = usePresence(showForm, 300)
  const { register, handleSubmit, reset, formState:{errors, isSubmitting} } = useForm({ resolver: zodResolver(addressSchema), defaultValues: empty })

  const load = async () => { if(!profile?.id) return; const r = await listAddresses(profile.id); setAddresses(r.data||[]) }
  useEffect(()=>{ load() }, [profile?.id])

  const openNew = () => { setEditing(null); reset(empty); setShowForm(true) }
  const openEdit = (a) => { setEditing(a); reset({ label:a.label||'', recipient_name:a.recipient_name||'', phone:a.phone||'', address_line:a.address_line||'', city:a.city||'', province:a.province||'', postal_code:a.postal_code||'', is_default:!!a.is_default }); setShowForm(true) }

  const onSubmit = async (values) => {
    const { error } = await upsertAddress(profile.id, { ...values, id: editing?.id })
    if (error) { push({ tone:'error', message:error.message }); return }
    push({ tone:'success', message: editing ? 'Alamat diperbarui.' : 'Alamat ditambahkan.' })
    setShowForm(false); setEditing(null); reset(empty); load()
  }
  const onDelete = async (id) => {
    if (!confirm('Hapus alamat ini?')) return
    const { error } = await deleteAddress(id)
    if (error) { push({ tone:'error', message:error.message }); return }
    push({ tone:'success', message:'Alamat dihapus.' }); load()
  }

  return (
    <div className="space-y-6">
      <div data-reveal className="glass-card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-ink)]">Alamat Pengiriman</h2>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Simpan alamat untuk mempercepat checkout.</p>
          </div>
          <button onClick={openNew} className="btn btn-primary btn-sm"><Plus size={16}/> Tambah Alamat</button>
        </div>

        {formPanel.mounted && (
          <form onSubmit={handleSubmit(onSubmit)} className={`glass-subtle mt-6 rounded-2xl p-5 ${formPanel.closing ? 'panel-leave' : 'panel-enter'}`}>
            <h3 className="text-base font-semibold text-[var(--color-ink)]">{editing ? 'Edit Alamat' : 'Alamat Baru'}</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div><label className="field-label">Label</label><input className={`input-field ${errors.label?'input-error':''}`} placeholder="Rumah / Kantor" {...register('label')} />{errors.label&&<p className="field-error">{errors.label.message}</p>}</div>
              <div><label className="field-label">Nama Penerima</label><input className={`input-field ${errors.recipient_name?'input-error':''}`} {...register('recipient_name')} />{errors.recipient_name&&<p className="field-error">{errors.recipient_name.message}</p>}</div>
              <div><label className="field-label">Nomor Telepon</label><input className={`input-field ${errors.phone?'input-error':''}`} {...register('phone')} />{errors.phone&&<p className="field-error">{errors.phone.message}</p>}</div>
              <div><label className="field-label">Kode Pos</label><input className={`input-field ${errors.postal_code?'input-error':''}`} {...register('postal_code')} />{errors.postal_code&&<p className="field-error">{errors.postal_code.message}</p>}</div>
              <div className="sm:col-span-2"><label className="field-label">Alamat Lengkap</label><textarea className={`input-field ${errors.address_line?'input-error':''}`} {...register('address_line')} />{errors.address_line&&<p className="field-error">{errors.address_line.message}</p>}</div>
              <div><label className="field-label">Kota/Kabupaten</label><input className={`input-field ${errors.city?'input-error':''}`} {...register('city')} />{errors.city&&<p className="field-error">{errors.city.message}</p>}</div>
              <div><label className="field-label">Provinsi</label><input className={`input-field ${errors.province?'input-error':''}`} {...register('province')} />{errors.province&&<p className="field-error">{errors.province.message}</p>}</div>
              <label className="flex items-center gap-3 text-sm text-[var(--color-ink-muted)] sm:col-span-2"><input type="checkbox" className="h-4 w-4 accent-[var(--color-accent)]" {...register('is_default')} /> Jadikan alamat utama</label>
            </div>
            <div className="mt-5 flex gap-3">
              <button type="submit" disabled={isSubmitting} className="btn btn-primary btn-sm">{isSubmitting?'Menyimpan...':'Simpan Alamat'}</button>
              <button type="button" onClick={()=>{setShowForm(false); setEditing(null)}} className="btn btn-ghost btn-sm">Batal</button>
            </div>
          </form>
        )}
      </div>

      {addresses.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {addresses.map((a)=>(
            <div key={a.id} className="card-surface card-hover p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-[var(--color-ink)]">{a.label}</p>
                    {a.is_default && <span className="badge badge-accent">Utama</span>}
                  </div>
                  <p className="mt-2 text-sm font-medium text-[var(--color-ink)]">{a.recipient_name}</p>
                  <p className="text-sm text-[var(--color-ink-muted)]">{a.phone}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={()=>openEdit(a)} className="icon-btn inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[var(--color-bg-soft)] text-[var(--color-ink-muted)]" aria-label="Edit"><Pencil size={16}/></button>
                  <button onClick={()=>onDelete(a.id)} className="icon-btn inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#FDF5F5] text-[var(--color-danger)]" aria-label="Hapus"><Trash2 size={16}/></button>
                </div>
              </div>
              <p className="mt-3 text-sm leading-7 text-[var(--color-ink-muted)]">{a.address_line}, {a.city}, {a.province} {a.postal_code}</p>
            </div>
          ))}
        </div>
      ) : !showForm && (
        <EmptyState icon={MapPin} title="Belum ada alamat" description="Tambahkan alamat pengiriman agar checkout lebih cepat." action={<button onClick={openNew} className="btn btn-primary">Tambah Alamat</button>} />
      )}
    </div>
  )
}
