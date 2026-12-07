import { Link } from 'react-router-dom'
import { Mail, MapPin, Phone } from 'lucide-react'
import { useSettingsStore } from '../../stores/settingsStore'

function InstagramIcon({ size = 18, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  )
}

export default function Footer() {
  const s = useSettingsStore((st) => st.settings)
  const logoSrc = s.logo_url || '/assets/branding/logo-horizontal.svg'
  const waNumber = (s.whatsapp || '0821-8806-1152').replace(/[^0-9]/g, '')
  const waLink = `https://wa.me/${waNumber.startsWith('0') ? '62' + waNumber.slice(1) : waNumber}`
  const igUrl = s.instagram_url || 'https://www.instagram.com/hbstore.apple/'
  const igHandle = (() => {
    try {
      const name = new URL(igUrl).pathname.replace(/\/+$/, '').split('/').filter(Boolean).pop()
      return name ? `@${name}` : '@hbstore.apple'
    } catch {
      return '@hbstore.apple'
    }
  })()
  const email = s.email || 'rafifalfathan12@gmail.com'
  const address = s.address || 'Jl. Kenanga Sari, Medan Selayang, Medan'
  const whatsapp = s.whatsapp || '0821-8806-1152'

  return (
    <footer className="border-t border-white/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.72),rgba(244,244,250,0.82))] backdrop-blur-md shadow-[0_-1px_0_rgba(23,23,23,0.06)]">
      <div className="container-page py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.2fr_0.7fr_0.7fr_1fr]">
          <div>
            <img src={logoSrc} alt={s.store_name || 'HBSTORE'} className="h-9 w-auto max-w-[160px] object-contain" />
            <p className="mt-5 max-w-sm text-sm leading-7 text-[var(--color-ink-muted)]">{s.store_description}</p>
            <div className="mt-5 flex items-center gap-3">
              {igUrl && <a href={igUrl} target="_blank" rel="noopener noreferrer" className="glass-pill icon-btn inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink-muted)] transition-[color,translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:text-[var(--color-ink)] active:scale-[0.98]" aria-label="Instagram"><InstagramIcon size={18} /></a>}
              {s.tiktok_url && <a href={s.tiktok_url} target="_blank" rel="noopener noreferrer" className="glass-pill icon-btn inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink-muted)] transition-[color,translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:text-[var(--color-ink)] active:scale-[0.98]" aria-label="TikTok"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 3v10.2a3.7 3.7 0 1 1-3-3.6V6.4a6.9 6.9 0 1 0 6.2 6.8V8a8.3 8.3 0 0 0 3.8 1.1V5.8A5.2 5.2 0 0 1 17.2 3H14Z"/></svg></a>}
            </div>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[var(--color-ink)]">Belanja</h4>
            <ul className="mt-4 space-y-3 text-sm text-[var(--color-ink-muted)]">
              <li><Link to="/products" className="transition-colors duration-150 hover:text-[var(--color-ink)]">Semua Produk</Link></li>
              <li><Link to="/promo" className="transition-colors duration-150 hover:text-[var(--color-ink)]">Promo</Link></li>
              <li><Link to="/products?category=iphone" className="transition-colors duration-150 hover:text-[var(--color-ink)]">iPhone</Link></li>
              <li><Link to="/products?category=macbook" className="transition-colors duration-150 hover:text-[var(--color-ink)]">MacBook</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[var(--color-ink)]">Bantuan</h4>
            <ul className="mt-4 space-y-3 text-sm text-[var(--color-ink-muted)]">
              <li><Link to="/about" className="transition-colors duration-150 hover:text-[var(--color-ink)]">Tentang Kami</Link></li>
              <li><Link to="/contact" className="transition-colors duration-150 hover:text-[var(--color-ink)]">Kontak</Link></li>
              <li><Link to="/account/orders" className="transition-colors duration-150 hover:text-[var(--color-ink)]">Lacak Pesanan</Link></li>
              <li><Link to="/faq" className="transition-colors duration-150 hover:text-[var(--color-ink)]">FAQ</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[var(--color-ink)]">Kontak Toko</h4>
            <ul className="mt-4 space-y-3 text-sm text-[var(--color-ink-muted)]">
              <li className="flex gap-3"><MapPin size={16} className="mt-0.5 shrink-0 text-[#777]" /><span>{address}</span></li>
              <li className="flex gap-3"><Phone size={16} className="mt-0.5 shrink-0 text-[#777]" /><a href={waLink} target="_blank" rel="noopener noreferrer" className="transition-colors duration-150 hover:text-[var(--color-ink)]">{whatsapp}</a></li>
              <li className="flex gap-3"><Mail size={16} className="mt-0.5 shrink-0 text-[#777]" /><a href={`mailto:${email}`} className="hover:text-[var(--color-ink)] break-all">{email}</a></li>
              <li className="flex gap-3"><InstagramIcon size={16} className="mt-0.5 shrink-0 text-[#777]" /><a href={igUrl} target="_blank" rel="noopener noreferrer" className="transition-colors duration-150 hover:text-[var(--color-ink)]">{igHandle}</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-[var(--color-line)] pt-6 text-xs text-[var(--color-ink-faint)] sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} {s.store_name || 'HBSTORE'}. Hak cipta dilindungi.</p>
          <p>{s.footer_text || 'Toko produk Apple baru & second terpercaya di Medan.'}</p>
        </div>
      </div>
    </footer>
  )
}
