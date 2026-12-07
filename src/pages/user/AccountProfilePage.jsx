import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { profileSchema, passwordSchema } from '../../schemas'
import { useAuthStore } from '../../stores/authStore'
import { useToastStore } from '../../stores/cartStore'
import { updateMyProfile, updateMyPassword } from '../../services/authService'

export default function AccountProfilePage() {
  const { profile, loadProfile, user } = useAuthStore()
  const push = useToastStore((s) => s.push)

  const profileForm = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { full_name: profile?.full_name || '', phone: profile?.phone || '' },
  })
  const passForm = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { new_password: '', confirm_password: '' },
  })

  useEffect(() => {
    if (profile) {
      profileForm.reset({ full_name: profile.full_name || '', phone: profile.phone || '' })
    }
  }, [profile, profileForm])

  const saveProfile = async (values) => {
    const { error } = await updateMyProfile(profile.id, values)
    if (error) {
      push({ tone: 'error', message: error.message })
      return
    }
    await loadProfile(user || { id: profile.id })
    push({ tone: 'success', message: 'Profil berhasil diperbarui.' })
  }

  const savePassword = async (values) => {
    const res = await updateMyPassword(values.new_password)
    if (res.demo) {
      push({ tone: 'info', message: res.error.message })
      passForm.reset()
      return
    }
    if (res.error) {
      push({ tone: 'error', message: res.error.message })
      return
    }
    push({ tone: 'success', message: 'Password berhasil diperbarui.' })
    passForm.reset()
  }

  return (
    <div className="space-y-6">
      <div data-reveal className="card-surface p-6">
        <h2 className="text-lg font-semibold text-[var(--color-ink)]">Profil</h2>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Perbarui informasi dasar akun Anda.</p>
        <form onSubmit={profileForm.handleSubmit(saveProfile)} className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="field-label">Username</label>
            <input className="input-field bg-[#FAFAFA]" value={profile?.username || ''} disabled />
            <p className="field-hint">Username digunakan untuk login.</p>
          </div>
          <div>
            <label className="field-label">Nama Lengkap</label>
            <input className={`input-field ${profileForm.formState.errors.full_name ? 'input-error' : ''}`} {...profileForm.register('full_name')} />
            {profileForm.formState.errors.full_name && <p className="field-error">{profileForm.formState.errors.full_name.message}</p>}
          </div>
          <div>
            <label className="field-label">Nomor Telepon (opsional)</label>
            <input className="input-field" placeholder="08xxxxxxxxxx" {...profileForm.register('phone')} />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={profileForm.formState.isSubmitting} className="btn btn-primary">{profileForm.formState.isSubmitting ? 'Menyimpan...' : 'Simpan Profil'}</button>
          </div>
        </form>
      </div>

      <div data-reveal className="card-surface p-6">
        <h2 className="text-lg font-semibold text-[var(--color-ink)]">Ganti Password</h2>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Gunakan password minimal 8 karakter dengan kombinasi huruf dan angka.</p>
        <form onSubmit={passForm.handleSubmit(savePassword)} className="mt-6 grid gap-5 sm:grid-cols-2 max-w-2xl">
          <div>
            <label className="field-label">Password Baru</label>
            <input type="password" className={`input-field ${passForm.formState.errors.new_password ? 'input-error' : ''}`} {...passForm.register('new_password')} />
            {passForm.formState.errors.new_password && <p className="field-error">{passForm.formState.errors.new_password.message}</p>}
          </div>
          <div>
            <label className="field-label">Konfirmasi Password</label>
            <input type="password" className={`input-field ${passForm.formState.errors.confirm_password ? 'input-error' : ''}`} {...passForm.register('confirm_password')} />
            {passForm.formState.errors.confirm_password && <p className="field-error">{passForm.formState.errors.confirm_password.message}</p>}
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={passForm.formState.isSubmitting} className="btn btn-outline">{passForm.formState.isSubmitting ? 'Menyimpan...' : 'Update Password'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
