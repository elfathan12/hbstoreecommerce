import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { registerSchema } from '../../schemas'
import { useAuthStore } from '../../stores/authStore'
import { useToastStore } from '../../stores/cartStore'
import { listBanners } from '../../services/bannerService'

export default function RegisterPage() {
  const registerUser = useAuthStore((s) => s.register)
  const push = useToastStore((s) => s.push)
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from
  const buyNowItem = location.state?.buyNowItem
  const [authBanner, setAuthBanner] = useState(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { full_name: '', username: '', password: '', confirm_password: '' },
  })

  useEffect(() => {
    let mounted = true
    listBanners({ placement: 'auth' }).then((r) => { if (mounted) setAuthBanner((r.data || [])[0] || null) })
    return () => { mounted = false }
  }, [])

  const onSubmit = async (values) => {
    const res = await registerUser({ username: values.username.trim(), password: values.password, full_name: values.full_name.trim() })
    if (!res.ok) { push({ tone: 'error', message: res.error || 'Registrasi gagal.' }); return }
    push({ tone: 'success', message: 'Akun berhasil dibuat.' })
    navigate(from || '/account', {
      replace: true,
      state: buyNowItem ? { mode: 'buy_now', buyNowItem } : undefined,
    })
  }

  return (
    <div className="container-page py-12 sm:py-16">
      <div className="glass-float mx-auto grid max-w-5xl overflow-hidden rounded-[28px] lg:grid-cols-2 animate-fade-up">
        <div className="px-6 py-10 sm:px-10 sm:py-12">
          <Link to="/"><img src="/assets/branding/logo-horizontal.svg" alt="HBSTORE" className="h-9 w-auto" /></Link>
          <span className="section-kicker mt-8">Buat akun</span>
          <h1 className="heading-2 text-[var(--color-ink)]">Daftar di HBSTORE</h1>
          <p className="mt-3 body-text">Buat akun untuk menyimpan alamat, melacak pesanan, dan checkout lebih cepat.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
            <div>
              <label className="field-label" htmlFor="full_name">Nama Lengkap</label>
              <input id="full_name" className={`input-field ${errors.full_name ? 'input-error' : ''}`} placeholder="Nama lengkap Anda" {...register('full_name')} />
              {errors.full_name && <p className="field-error">{errors.full_name.message}</p>}
            </div>
            <div>
              <label className="field-label" htmlFor="username">Username</label>
              <input id="username" className={`input-field ${errors.username ? 'input-error' : ''}`} autoComplete="username" placeholder="Pilih username" {...register('username')} />
              <p className="field-hint">Gunakan huruf, angka, titik, underscore, atau strip.</p>
              {errors.username && <p className="field-error">{errors.username.message}</p>}
            </div>
            <div>
              <label className="field-label" htmlFor="password">Password</label>
              <input id="password" type="password" className={`input-field ${errors.password ? 'input-error' : ''}`} autoComplete="new-password" placeholder="Minimal 8 karakter" {...register('password')} />
              {errors.password && <p className="field-error">{errors.password.message}</p>}
            </div>
            <div>
              <label className="field-label" htmlFor="confirm_password">Konfirmasi Password</label>
              <input id="confirm_password" type="password" className={`input-field ${errors.confirm_password ? 'input-error' : ''}`} autoComplete="new-password" placeholder="Ulangi password" {...register('confirm_password')} />
              {errors.confirm_password && <p className="field-error">{errors.confirm_password.message}</p>}
            </div>
            <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full">{isSubmitting ? 'Memproses...' : 'Buat Akun'}</button>
          </form>

          <p className="mt-6 text-sm text-[var(--color-ink-muted)]">Sudah punya akun? <Link to="/login" state={location.state} className="font-semibold text-[var(--color-accent)] hover:text-[var(--color-accent-hover)]">Masuk</Link></p>
        </div>
        <div className="hidden lg:block bg-[#F7F7F8]">
          <img src={authBanner?.image_url || '/assets/photos/banners/hero-ecosystem.webp'} alt={authBanner?.title || 'HBSTORE'} className="h-full w-full object-cover" loading="lazy" />
        </div>
      </div>
    </div>
  )
}
