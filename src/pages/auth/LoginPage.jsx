import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { loginSchema } from '../../schemas'
import { useAuthStore } from '../../stores/authStore'
import { useToastStore } from '../../stores/cartStore'
import { isSupabaseConfigured } from '../../config/supabase'
import { listBanners } from '../../services/bannerService'

export default function LoginPage() {
  const login = useAuthStore((s) => s.login)
  const push = useToastStore((s) => s.push)
  const navigate = useNavigate()
  const location = useLocation()
  const [authBanner, setAuthBanner] = useState(null)
  const from = location.state?.from
  const buyNowItem = location.state?.buyNowItem
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  })

  useEffect(() => {
    let mounted = true
    listBanners({ placement: 'auth' }).then((r) => { if (mounted) setAuthBanner((r.data || [])[0] || null) })
    return () => { mounted = false }
  }, [])

  const onSubmit = async (values) => {
    const res = await login(values.username.trim(), values.password)
    if (!res.ok) {
      push({ tone: 'error', message: res.error || 'Login gagal.' })
      return
    }
    push({ tone: 'success', message: 'Berhasil masuk.' })
    const role = res.profile?.role
    const target = from || (role === 'admin' ? '/admin' : '/account')
    navigate(target, {
      replace: true,
      state: buyNowItem ? { mode: 'buy_now', buyNowItem } : undefined,
    })
  }

  return (
    <div className="container-page py-12 sm:py-16">
      <div className="glass-float mx-auto grid max-w-5xl overflow-hidden rounded-[28px] lg:grid-cols-2 animate-fade-up">
        <div className="hidden lg:block bg-[#F7F7F8]">
          <img src={authBanner?.image_url || '/assets/photos/banners/hero-macbook.webp'} alt={authBanner?.title || 'HBSTORE'} className="h-full w-full object-cover" loading="lazy" />
        </div>
        <div className="px-6 py-10 sm:px-10 sm:py-12">
          <Link to="/"><img src="/assets/branding/logo-horizontal.svg" alt="HBSTORE" className="h-9 w-auto" /></Link>
          <span className="section-kicker mt-8">Selamat datang</span>
          <h1 className="heading-2 text-[var(--color-ink)]">Masuk ke akun Anda</h1>
          <p className="mt-3 body-text">Gunakan username dan password untuk mengakses akun HBSTORE.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
            <div>
              <label className="field-label" htmlFor="username">Username</label>
              <input id="username" className={`input-field ${errors.username ? 'input-error' : ''}`} autoComplete="username" placeholder="Masukkan username" {...register('username')} />
              {errors.username && <p className="field-error">{errors.username.message}</p>}
            </div>
            <div>
              <label className="field-label" htmlFor="password">Password</label>
              <input id="password" type="password" className={`input-field ${errors.password ? 'input-error' : ''}`} autoComplete="current-password" placeholder="Masukkan password" {...register('password')} />
              {errors.password && <p className="field-error">{errors.password.message}</p>}
            </div>
            <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full">{isSubmitting ? 'Memproses...' : 'Masuk'}</button>
          </form>

          <p className="mt-6 text-sm text-[var(--color-ink-muted)]">Belum punya akun? <Link to="/register" state={location.state} className="font-semibold text-[var(--color-accent)] hover:text-[var(--color-accent-hover)]">Daftar sekarang</Link></p>
          <p className="mt-3 text-xs leading-6 text-[var(--color-ink-faint)]">
            Lupa password? Hubungi admin melalui halaman <Link to="/contact" className="underline text-[var(--color-ink-muted)]">Kontak</Link> untuk pemulihan akun secara aman.
          </p>

          {!isSupabaseConfigured && (
            <div className="glass mt-6 rounded-xl p-4 text-xs leading-6 text-[var(--color-ink-muted)]">
              <p className="font-semibold text-[var(--color-ink)]">Mode demo lokal (Supabase belum dikonfigurasi)</p>
              <p>Admin: <span className="font-mono">admin / admin123</span> · Pelanggan: <span className="font-mono">pelanggan / pelanggan123</span></p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
