import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Package, Layers, ShoppingCart, CreditCard, Users, Image, TicketPercent, BarChart3, Settings, MessageSquare, ArrowLeft, LogOut } from 'lucide-react'
import { useAuthStore } from '../stores/authStore'

const items = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Produk', icon: Package },
  { to: '/admin/categories', label: 'Kategori', icon: Layers },
  { to: '/admin/orders', label: 'Pesanan', icon: ShoppingCart },
  { to: '/admin/payments', label: 'Pembayaran', icon: CreditCard },
  { to: '/admin/users', label: 'Pengguna', icon: Users },
  { to: '/admin/promotions', label: 'Promo', icon: TicketPercent },
  { to: '/admin/reports', label: 'Laporan', icon: BarChart3 },
  { to: '/admin/banners', label: 'Banner', icon: Image },
  { to: '/admin/messages', label: 'Pesan', icon: MessageSquare },
  { to: '/admin/settings', label: 'Pengaturan Toko', icon: Settings },
]

export default function AdminLayout() {
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()

  const onLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-[#F7F7F8] lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="border-b border-[var(--color-line)] bg-white lg:min-h-screen lg:border-b-0 lg:border-r flex flex-col">
        <div className="flex items-center justify-between gap-4 px-5 py-5 border-b border-[var(--color-line-soft)]">
          <Link to="/admin" className="flex items-center gap-3">
            <img src="/assets/branding/logo-mark.svg" alt="HBSTORE" className="h-9 w-9" />
            <div>
              <p className="text-sm font-bold text-[var(--color-ink)]">HBSTORE</p>
              <p className="text-[11px] text-[var(--color-ink-faint)]">Admin Panel</p>
            </div>
          </Link>
          <Link to="/" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-line)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]" aria-label="Ke toko"><ArrowLeft size={16} /></Link>
        </div>
        <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col lg:overflow-visible flex-1">
          {items.map((item) => {
            const Icon = item.icon
            return (
              <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap transition ${isActive ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)]' : 'text-[var(--color-ink-muted)] hover:bg-[var(--color-bg-soft)] hover:text-[var(--color-ink)]'}`}>
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
          <button onClick={onLogout} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap text-[var(--color-danger)] hover:bg-[#FDF5F5] lg:mt-4">
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </nav>
      </aside>
      <div className="min-w-0">
        <div className="border-b border-[var(--color-line)] bg-white px-5 py-4 lg:px-8">
          <p className="text-sm text-[var(--color-ink-muted)]">Kelola toko HBSTORE dengan aman. Semua perubahan produk, stok, dan pengaturan tersimpan di sistem.</p>
        </div>
        <main className="p-5 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
