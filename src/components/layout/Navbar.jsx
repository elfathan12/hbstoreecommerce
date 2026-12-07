import { NavLink, Link, useNavigate } from 'react-router-dom'
import { Search, ShoppingBag, Heart, User, Menu, X, LogOut, LayoutDashboard } from 'lucide-react'
import { useState } from 'react'
import { useCartStore } from '../../stores/cartStore'
import { useAuthStore } from '../../stores/authStore'
import { useSettingsStore } from '../../stores/settingsStore'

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

  const logoSrc = settings.logo_url || '/assets/branding/logo-horizontal.svg'

  const onSearch = (e) => {
    e.preventDefault()
    if (!q.trim()) return
    navigate(`/search?q=${encodeURIComponent(q.trim())}`)
    setOpen(false)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--color-line)] bg-white/92 backdrop-blur-md">
      <div className="container-page flex min-h-[72px] items-center justify-between gap-4">
        <Link to="/" className="flex shrink-0 items-center" aria-label={settings.store_name || 'HBSTORE'}>
          <img src={logoSrc} alt={settings.store_name || 'HBSTORE'} className="h-9 w-auto max-w-[160px] object-contain" />
        </Link>

        <nav className="hidden items-center gap-7 lg:flex">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => `text-sm font-medium transition ${isActive ? 'text-[var(--color-ink)]' : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'}`}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <form onSubmit={onSearch} className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A8A90]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} className="h-10 w-[220px] rounded-full border border-[var(--color-line)] bg-[var(--color-bg-soft)] pl-9 pr-4 text-sm outline-none transition focus:border-[#CFC7E8] focus:bg-white" placeholder="Cari produk Apple..." />
          </form>
          <Link to="/account/wishlist" className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-[var(--color-bg-soft)] hover:text-[var(--color-ink)]" aria-label="Wishlist"><Heart size={20} /></Link>
          <Link to="/cart" className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-[var(--color-bg-soft)] hover:text-[var(--color-ink)]" aria-label="Keranjang">
            <ShoppingBag size={20} />
            {count > 0 && <span className="absolute -right-0.5 -top-0.5 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-[var(--color-accent)] px-1 text-[10px] font-bold text-white">{count}</span>}
          </Link>
          {profile ? (
            <div className="ml-1 flex items-center gap-2">
              <Link to={profile.role === 'admin' ? '/admin' : '/account'} className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--color-line)] px-4 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-bg-soft)]">
                {profile.role === 'admin' ? <LayoutDashboard size={16} /> : <User size={16} />}
                <span className="max-w-[120px] truncate">{profile.full_name || profile.username}</span>
              </Link>
              <button onClick={async () => { await logout(); navigate('/') }} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-[var(--color-bg-soft)]" aria-label="Keluar"><LogOut size={18} /></button>
            </div>
          ) : (
            <Link to="/login" className="ml-1 inline-flex h-10 items-center gap-2 rounded-full bg-[var(--color-accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2">
              <User size={16} /> Masuk
            </Link>
          )}
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <Link to="/cart" className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink)]" aria-label="Keranjang">
            <ShoppingBag size={20} />
            {count > 0 && <span className="absolute right-0 top-0 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-[var(--color-accent)] px-1 text-[10px] font-bold text-white">{count}</span>}
          </Link>
          <button onClick={() => setOpen((v) => !v)} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink)]" aria-label="Menu">{open ? <X size={22} /> : <Menu size={22} />}</button>
        </div>
      </div>

      {open && (
        <div className="border-t border-[var(--color-line)] bg-white md:hidden">
          <div className="container-page py-4 space-y-4">
            <form onSubmit={onSearch} className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A8A90]" />
              <input value={q} onChange={(e) => setQ(e.target.value)} className="input-field pl-9" placeholder="Cari produk Apple..." />
            </form>
            <nav className="flex flex-col">
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.to === '/'} onClick={() => setOpen(false)} className={({ isActive }) => `py-3 text-sm font-medium border-b border-[var(--color-line-soft)] ${isActive ? 'text-[var(--color-ink)]' : 'text-[var(--color-ink-muted)]'}`}>{item.label}</NavLink>
              ))}
              <Link to="/account/wishlist" onClick={() => setOpen(false)} className="py-3 text-sm font-medium text-[var(--color-ink-muted)] border-b border-[var(--color-line-soft)]">Wishlist</Link>
              {profile ? (
                <>
                  <Link to={profile.role === 'admin' ? '/admin' : '/account'} onClick={() => setOpen(false)} className="py-3 text-sm font-medium text-[var(--color-ink-muted)] border-b border-[var(--color-line-soft)]">{profile.role === 'admin' ? 'Dashboard Admin' : 'Akun Saya'}</Link>
                  <button onClick={async () => { await logout(); setOpen(false); navigate('/') }} className="py-3 text-left text-sm font-medium text-[var(--color-danger)]">Keluar</button>
                </>
              ) : (
                <Link to="/login" onClick={() => setOpen(false)} className="py-3 text-sm font-medium text-[var(--color-accent)]">Masuk / Daftar</Link>
              )}
            </nav>
          </div>
        </div>
      )}
    </header>
  )
}
