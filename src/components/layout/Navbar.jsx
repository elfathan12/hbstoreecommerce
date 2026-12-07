import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom'
import { Search, ShoppingBag, Heart, User, Menu, X, LogOut, LayoutDashboard } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useCartStore } from '../../stores/cartStore'
import { useAuthStore } from '../../stores/authStore'
import { useSettingsStore } from '../../stores/settingsStore'
import { usePresence, useScrolled } from '../../hooks/useMotion'

const navItems = [
  { to: '/', label: 'Home' },
  { to: '/products', label: 'Produk' },
  { to: '/promo', label: 'Promo' },
  { to: '/about', label: 'Tentang' },
  { to: '/contact', label: 'Kontak' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const count = useCartStore((s) => s.count())
  const profile = useAuthStore((s) => s.profile)
  const logout = useAuthStore((s) => s.logout)
  const settings = useSettingsStore((s) => s.settings)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const scrolled = useScrolled(8)
  const menu = usePresence(open, 300)
  const logoSrc = settings.logo_url || '/assets/branding/logo-horizontal.svg'

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const onSearch = (e) => {
    e.preventDefault()
    if (!q.trim()) return
    navigate(`/search?q=${encodeURIComponent(q.trim())}`)
    setOpen(false)
  }

  return (
    <header className="site-header" data-scrolled={scrolled || open ? 'true' : 'false'}>
      <div className="container-page flex min-h-[72px] items-center justify-between gap-4">
        <Link to="/" className="flex shrink-0 items-center" aria-label={settings.store_name || 'HBSTORE'}>
          <img src={logoSrc} alt={settings.store_name || 'HBSTORE'} className="h-9 w-auto max-w-[160px] object-contain" />
        </Link>

        <nav className="hidden items-center gap-7 lg:flex">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => `nav-link text-sm font-medium transition-colors ${isActive ? 'active text-[var(--color-ink)]' : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'}`}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <form onSubmit={onSearch} className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A8A90]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} className="glass-pill h-10 w-[220px] rounded-full pl-9 pr-4 text-sm outline-none transition-[background,box-shadow] duration-200 hover:bg-white/90 focus:bg-white focus:shadow-[inset_0_1px_0_#fff,0_0_0_1px_rgba(91,60,196,0.45),0_0_0_4px_rgba(91,60,196,0.12)]" placeholder="Cari produk Apple..." />
          </form>
          <Link to="/account/wishlist" className="icon-btn relative inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-white/80 hover:text-[var(--color-ink)] hover:shadow-[inset_0_1px_0_#fff,0_0_0_1px_rgba(23,23,23,0.06),0_3px_10px_-2px_rgba(28,20,68,0.08)]" aria-label="Wishlist"><Heart size={20} /></Link>
          <Link to="/cart" className="icon-btn relative inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-white/80 hover:text-[var(--color-ink)] hover:shadow-[inset_0_1px_0_#fff,0_0_0_1px_rgba(23,23,23,0.06),0_3px_10px_-2px_rgba(28,20,68,0.08)]" aria-label="Keranjang">
            <ShoppingBag size={20} />
            {count > 0 && <span key={count} className="animate-bump absolute -right-0.5 -top-0.5 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-[var(--color-accent)] px-1 text-[10px] font-bold text-white shadow-[0_2px_6px_-1px_rgba(91,60,196,0.55)] ring-2 ring-white/90">{count}</span>}
          </Link>
          {profile ? (
            <div className="ml-1 flex items-center gap-2">
              <Link to={profile.role === 'admin' ? '/admin' : '/account'} className="glass-pill inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium text-[var(--color-ink)] transition-[background,box-shadow,scale] duration-200 hover:bg-white/92 active:scale-[0.98]">
                {profile.role === 'admin' ? <LayoutDashboard size={16} /> : <User size={16} />}
                <span className="max-w-[120px] truncate">{profile.full_name || profile.username}</span>
              </Link>
              <button onClick={async () => { await logout(); navigate('/') }} className="icon-btn inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-white/80 hover:text-[var(--color-ink)] hover:shadow-[inset_0_1px_0_#fff,0_0_0_1px_rgba(23,23,23,0.06),0_3px_10px_-2px_rgba(28,20,68,0.08)]" aria-label="Keluar"><LogOut size={18} /></button>
            </div>
          ) : (
            <Link to="/login" className="ml-1 inline-flex h-10 items-center gap-2 rounded-full bg-[var(--color-accent)] px-5 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_12px_-4px_rgba(91,60,196,0.35)] transition-[background-color,box-shadow,scale] duration-200 hover:bg-[var(--color-accent-hover)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_8px_18px_-6px_rgba(91,60,196,0.42)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2">
              <User size={16} /> Masuk
            </Link>
          )}
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <Link to="/cart" className="icon-btn relative inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink)]" aria-label="Keranjang">
            <ShoppingBag size={20} />
            {count > 0 && <span key={count} className="animate-bump absolute right-0 top-0 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-[var(--color-accent)] px-1 text-[10px] font-bold text-white ring-2 ring-white/90">{count}</span>}
          </Link>
          <button onClick={() => setOpen((v) => !v)} className="icon-btn inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink)]" aria-label="Menu" aria-expanded={open}><span key={open ? 'x' : 'menu'} className="animate-pop inline-flex">{open ? <X size={22} /> : <Menu size={22} />}</span></button>
        </div>
      </div>

      {menu.mounted && (
        <>
          <div onClick={() => setOpen(false)} data-state={menu.closing ? 'closing' : 'open'} className="backdrop-glass fixed inset-0 top-[72px] z-40 md:hidden" aria-hidden="true" />
          <div className="mobile-menu absolute inset-x-0 top-full z-50 md:hidden" data-state={menu.closing ? 'closing' : 'open'}>
            <div className="container-page py-4 space-y-4">
              <form onSubmit={onSearch} className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A8A90]" />
                <input value={q} onChange={(e) => setQ(e.target.value)} className="input-field pl-9" placeholder="Cari produk Apple..." />
              </form>
              <nav className="stagger-appear flex flex-col">
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.to === '/'} onClick={() => setOpen(false)} className={({ isActive }) => `py-3 text-sm font-medium border-b border-[var(--color-line-soft)] transition-colors hover:text-[var(--color-ink)] ${isActive ? 'text-[var(--color-ink)]' : 'text-[var(--color-ink-muted)]'}`}>{item.label}</NavLink>
              ))}
              <Link to="/account/wishlist" onClick={() => setOpen(false)} className="py-3 text-sm font-medium text-[var(--color-ink-muted)] border-b border-[var(--color-line-soft)] transition-colors hover:text-[var(--color-ink)]">Wishlist</Link>
              {profile ? (
                <>
                  <Link to={profile.role === 'admin' ? '/admin' : '/account'} onClick={() => setOpen(false)} className="py-3 text-sm font-medium text-[var(--color-ink-muted)] border-b border-[var(--color-line-soft)] transition-colors hover:text-[var(--color-ink)]">{profile.role === 'admin' ? 'Dashboard Admin' : 'Akun Saya'}</Link>
                  <button onClick={async () => { await logout(); setOpen(false); navigate('/') }} className="py-3 text-left text-sm font-medium text-[var(--color-danger)] transition-opacity hover:opacity-80">Keluar</button>
                </>
              ) : (
                <Link to="/login" onClick={() => setOpen(false)} className="py-3 text-sm font-medium text-[var(--color-accent)] transition-colors hover:text-[var(--color-accent-hover)]">Masuk / Daftar</Link>
              )}
            </nav>
            </div>
          </div>
        </>
      )}
    </header>
  )
}
