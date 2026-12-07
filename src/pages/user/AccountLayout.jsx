import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { User, Package, MapPin, Heart, LogOut } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'

const items = [
  { to: '/account', label: 'Ringkasan', icon: User, end: true },
  { to: '/account/orders', label: 'Pesanan Saya', icon: Package },
  { to: '/account/addresses', label: 'Alamat', icon: MapPin },
  { to: '/account/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/account/profile', label: 'Profil & Password', icon: User },
]

export default function AccountLayout() {
  const profile = useAuthStore((s) => s.profile)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()

  return (
    <div className="container-page py-8 sm:py-10">
      <span className="section-kicker">Akun</span>
      <h1 className="heading-2 text-[var(--color-ink)]">Halo, {profile?.full_name || profile?.username || 'Pelanggan'}</h1>
      <p className="mt-2 body-text">Kelola profil, alamat, wishlist, dan pesanan Anda.</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="card-surface h-fit p-3">
          <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
            {items.map((item) => {
              const Icon = item.icon
              return (
                <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap transition ${isActive ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)]' : 'text-[var(--color-ink-muted)] hover:bg-[var(--color-bg-soft)] hover:text-[var(--color-ink)]'}`}>
                  <Icon size={18} /><span>{item.label}</span>
                </NavLink>
              )
            })}
            <button onClick={async () => { await logout(); navigate('/') }} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--color-danger)] hover:bg-[#FDF5F5] whitespace-nowrap">
              <LogOut size={18} /><span>Keluar</span>
            </button>
          </nav>
        </aside>
        <div className="min-w-0"><Outlet /></div>
      </div>
    </div>
  )
}
