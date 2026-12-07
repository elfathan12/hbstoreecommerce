import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, HeartHandshake, Sparkles, PackageCheck } from 'lucide-react'
import { listBanners } from '../../services/bannerService'

const values = [
  { icon: ShieldCheck, title: 'Produk Asli & Teruji', desc: 'Setiap unit second melewati pengecekan kualitas, dan produk baru yang kami jual dipastikan asli agar Anda belanja dengan tenang.' },
  { icon: Sparkles, title: 'Kondisi Transparan', desc: 'Informasi kondisi, kelengkapan, dan spesifikasi produk disampaikan jelas sehingga Anda tahu persis apa yang dibeli.' },
  { icon: HeartHandshake, title: 'Pelayanan Responsif', desc: 'Tim HBSTORE siap membantu konsultasi produk, konfirmasi ketersediaan, hingga after-sales dengan respon yang cepat dan ramah.' },
  { icon: PackageCheck, title: 'Medan & Seluruh Indonesia', desc: 'Melayani pembelian langsung area Medan serta pengiriman aman ke berbagai kota di seluruh Indonesia.' },
]

export default function AboutPage() {
  const [ecosystemBanner, setEcosystemBanner] = useState(null)
  const [aboutBanner, setAboutBanner] = useState(null)

  useEffect(() => {
    let mounted = true
    Promise.all([listBanners({ placement: 'ecosystem' }), listBanners({ placement: 'about' })]).then(([eco, ab]) => {
      if (!mounted) return
      setEcosystemBanner((eco.data || [])[0] || null)
      setAboutBanner((ab.data || [])[0] || null)
    })
    return () => { mounted = false }
  }, [])

  const heroBanner = ecosystemBanner || aboutBanner

  return (
    <div>
      <section className="ambient-band border-b border-[rgba(23,23,23,0.07)]">
        <div className="container-page grid items-center gap-8 py-10 lg:grid-cols-2 lg:py-14">
          <div className="stagger-appear">
            <span className="section-kicker">Tentang HBSTORE</span>
            <h1 className="heading-1 text-[var(--color-ink)]">Produk Apple baru & second terpercaya, berbasis di Medan.</h1>
            <p className="mt-5 body-text max-w-xl">HBSTORE adalah toko online khusus produk Apple. Kami menghadirkan pengalaman belanja yang bersih, mudah, dan terpercaya — dari memilih produk hingga memantau pesanan.</p>
            <div className="mt-8"><Link to="/products" className="btn btn-primary">Jelajahi Produk</Link></div>
          </div>
          <div className="hero-glass-frame overflow-hidden rounded-[28px] p-2 animate-fade-up">
            <img src={heroBanner?.image_url || '/assets/photos/banners/hero-ecosystem.webp'} alt={heroBanner?.title || 'Produk Apple HBSTORE'} className="h-full w-full rounded-[20px] object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.015]" loading="lazy" />
          </div>
        </div>
      </section>

      <section className="section-pad">
        <div className="container-page">
          <div data-reveal className="max-w-3xl">
            <span className="section-kicker">Cerita Kami</span>
            <h2 className="heading-2 text-[var(--color-ink)]">Pilihan Apple yang jelas, jujur, dan mudah dijangkau.</h2>
            <p className="mt-4 body-text">HBSTORE dibuat untuk memudahkan pelanggan menemukan produk Apple dalam satu tempat. Mulai dari iPhone, iPad, MacBook, Apple Watch, AirPods, hingga aksesoris pendukung — semuanya dikelola dalam katalog yang rapi dan mudah dijelajahi.</p>
            <p className="mt-4 body-text">Setiap unit kami periksa dengan teliti dan kami sampaikan kondisinya secara apa adanya, sehingga Anda bisa memutuskan dengan nyaman. Dengan pelayanan yang responsif, HBSTORE melayani pembelian area Medan maupun pengiriman ke seluruh Indonesia.</p>
          </div>
        </div>
      </section>

      <section className="section-pad pt-0">
        <div className="container-page">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v) => { const Icon = v.icon; return (
              <div key={v.title} className="group card-surface card-hover p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"><Icon size={20} /></div>
                <h3 className="mt-5 text-base font-semibold text-[var(--color-ink)]">{v.title}</h3>
                <p className="mt-2 text-sm leading-7 text-[var(--color-ink-muted)]">{v.desc}</p>
              </div>
            )})}
          </div>
        </div>
      </section>

      <section className="pb-16">
        <div className="container-page">
          <div data-reveal className="glass-banner overflow-hidden rounded-[28px]">
            <div className="grid items-center lg:grid-cols-2">
              <div className="px-6 py-10 sm:px-10">
                <span className="section-kicker">Komitmen</span>
                <h2 className="heading-2 text-[var(--color-ink)]">Belanja Apple lebih yakin, bersama HBSTORE.</h2>
                <p className="mt-4 body-text">Kami berkomitmen menghadirkan produk Apple asli dengan kondisi yang jujur, harga bersaing, dan dukungan yang sigap—baik untuk pelanggan di Medan maupun yang memesan dari luar kota.</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to="/contact" className="btn btn-primary">Hubungi Kami</Link>
                  <Link to="/products" className="btn btn-outline">Lihat Produk</Link>
                </div>
              </div>
              <div className="min-h-[280px] h-full overflow-hidden"><img src={(aboutBanner || ecosystemBanner)?.image_url || '/assets/photos/banners/about-banner.webp'} alt={(aboutBanner || ecosystemBanner)?.title || 'HBSTORE'} className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.015]" loading="lazy" /></div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
