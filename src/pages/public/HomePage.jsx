import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ShieldCheck, Truck, BadgeCheck, Headset } from 'lucide-react'
import { listProducts } from '../../services/productService'
import { listCategories } from '../../services/categoryService'
import { listBanners } from '../../services/bannerService'
import ProductCard from '../../components/product/ProductCard'
import { SectionHeading, CategoryCard, BannerCTA } from '../../components/common/Sections'
import { PageLoading } from '../../components/common/States'

const valueProps = [
  { icon: BadgeCheck, title: 'Khusus Produk Apple', desc: 'Fokus pada iPhone, iPad, Mac, Watch, AirPods, dan aksesoris pilihan.' },
  { icon: ShieldCheck, title: 'Checkout Aman', desc: 'Alur pesanan jelas, status pembayaran transparan, dan data divalidasi sistem.' },
  { icon: Truck, title: 'Pengiriman Terpantau', desc: 'Nomor resi dan status pesanan dapat diikuti dari akun Anda.' },
  { icon: Headset, title: 'Dukungan Responsif', desc: 'Kontak toko dan informasi bantuan dapat dikelola langsung oleh admin.' },
]

export default function HomePage() {
  const [loading, setLoading] = useState(true)
  const [featured, setFeatured] = useState([])
  const [latest, setLatest] = useState([])
  const [categories, setCategories] = useState([])
  const [heroBanner, setHeroBanner] = useState(null)
  const [promoBanner, setPromoBanner] = useState(null)
  const [ecosystemBanner, setEcosystemBanner] = useState(null)

  useEffect(() => {
    let mounted = true
    async function load() {
      setLoading(true)
      const [f, l, c, b] = await Promise.all([
        listProducts({ featured: true, limit: 4 }),
        listProducts({ limit: 8, sort: 'newest' }),
        listCategories(),
        listBanners(),
      ])
      if (!mounted) return
      setFeatured(f.data || [])
      setLatest(l.data || [])
      setCategories((c.data || []).slice(0, 6))
      const banners = b.data || []
      setHeroBanner(banners.find((x) => x.placement === 'home_hero') || null)
      setPromoBanner(banners.find((x) => x.placement === 'promo') || null)
      setEcosystemBanner(banners.find((x) => x.placement === 'ecosystem') || null)
      setLoading(false)
    }
    load()
    return () => {
      mounted = false
    }
  }, [])

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-[var(--color-line)] bg-white">
        <div className="container-page py-6 sm:py-8">
          <div className="relative overflow-hidden rounded-[28px] border border-[var(--color-line)] bg-[#F7F7F8] shadow-[var(--shadow-soft)]">
            <img
              src="/assets/banners/iphone-18.svg"
              alt="iPhone 18 Pro - HBSTORE"
              className="h-[260px] w-full object-cover sm:h-[380px] lg:h-[520px]"
              loading="eager"
            />
          </div>
          <div className="mx-auto mt-8 max-w-3xl text-center">
            <span className="section-kicker">HBSTORE</span>
            <h1 className="heading-display text-[var(--color-ink)]">
              {heroBanner?.title || 'Perangkat Apple premium untuk gaya hidup modern.'}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-[var(--color-ink-muted)]">
              {heroBanner?.subtitle || 'Temukan iPhone, iPad, MacBook, Apple Watch, AirPods, dan aksesoris pilihan dalam pengalaman belanja yang rapi, aman, dan nyaman.'}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to={heroBanner?.cta_link || '/products'} className="btn btn-primary">
                {heroBanner?.cta_label || 'Belanja Sekarang'} <ArrowRight size={16} />
              </Link>
              <Link to="/promo" className="btn btn-outline">Lihat Promo</Link>
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-[var(--color-ink-muted)]">
              <span>Produk Apple pilihan</span>
              <span className="hidden sm:inline text-[#D0D0D4]">·</span>
              <span>Pembayaran terverifikasi</span>
              <span className="hidden sm:inline text-[#D0D0D4]">·</span>
              <span>Pengiriman terpantau</span>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="section-pad">
        <div className="container-page">
          <SectionHeading kicker="Kategori" title="Pilih perangkat Apple favorit Anda" description="Kategori utama HBSTORE untuk membantu Anda menemukan produk dengan cepat." action={<Link to="/products" className="btn btn-ghost">Lihat semua <ArrowRight size={16} /></Link>} />
          {loading ? <PageLoading /> : categories.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {categories.map((c) => <CategoryCard key={c.id} category={c} />)}
            </div>
          ) : (
            <div className="card-surface p-10 text-center">
              <p className="text-base font-semibold text-[var(--color-ink)]">Kategori belum tersedia</p>
              <p className="mt-2 text-sm text-[var(--color-ink-muted)]">Admin dapat menambahkan kategori dari dashboard untuk mulai menampilkan koleksi produk.</p>
            </div>
          )}
        </div>
      </section>

      {/* Featured */}
      <section className="section-pad pt-0">
        <div className="container-page">
          <SectionHeading kicker="Pilihan HBSTORE" title="Produk unggulan" description="Pilihan produk Apple yang layak jadi sorotan utama toko Anda." action={<Link to="/products?featured=1" className="btn btn-ghost">Lihat produk <ArrowRight size={16} /></Link>} />
          {loading ? <PageLoading /> : featured.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          ) : (
            <div className="card-surface px-6 py-14 text-center">
              <p className="text-base font-semibold text-[var(--color-ink)]">Belum ada produk unggulan</p>
              <p className="mt-2 text-sm text-[var(--color-ink-muted)]">Tandai produk sebagai unggulan dari dashboard admin agar tampil di bagian ini.</p>
              <div className="mt-6"><Link to="/products" className="btn btn-outline">Jelajahi Produk</Link></div>
            </div>
          )}
        </div>
      </section>

      {/* Promo banner */}
      <section className="pb-4">
        <div className="container-page">
          <BannerCTA
            eyebrow="Promo Spesial"
            title={promoBanner?.title || 'Upgrade perangkat Apple Anda dengan penawaran terbaik.'}
            description={promoBanner?.subtitle || 'Pantau promo aktif, voucher, dan produk pilihan yang dikelola langsung dari dashboard HBSTORE.'}
            primary={<Link to={promoBanner?.cta_link || '/promo'} className="btn btn-accent">{promoBanner?.cta_label || 'Lihat Promo'}</Link>}
            secondary={<Link to="/products" className="btn btn-outline">Belanja Produk</Link>}
            image={promoBanner?.image_url || '/assets/photos/banners/promo-banner.webp'}
            imageAlt={promoBanner?.title || 'Promo HBSTORE'}
          />
        </div>
      </section>

      {/* Latest */}
      <section className="section-pad">
        <div className="container-page">
          <SectionHeading kicker="Terbaru" title="Produk terbaru di HBSTORE" description="Koleksi terbaru yang siap dikelola dan ditampilkan dari sistem." action={<Link to="/products?sort=newest" className="btn btn-ghost">Semua produk <ArrowRight size={16} /></Link>} />
          {loading ? <PageLoading /> : latest.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {latest.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          ) : (
            <div className="card-surface px-6 py-14 text-center">
              <p className="text-base font-semibold text-[var(--color-ink)]">Katalog sedang disiapkan</p>
              <p className="mt-2 text-sm text-[var(--color-ink-muted)]">Produk yang ditambahkan admin akan muncul otomatis di sini.</p>
            </div>
          )}
        </div>
      </section>

      {/* Value props */}
      <section className="border-y border-[var(--color-line)] bg-[var(--color-bg-soft)] section-pad">
        <div className="container-page">
          <SectionHeading align="center" kicker="Kenapa HBSTORE" title="Pengalaman belanja yang rapi dan terpercaya" description="Didesain untuk kebutuhan toko Apple modern: fokus produk, checkout jelas, dan pengelolaan admin yang aman." />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {valueProps.map((v) => {
              const Icon = v.icon
              return (
                <div key={v.title} className="rounded-2xl border border-[var(--color-line)] bg-white p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)]"><Icon size={20} /></div>
                  <h3 className="mt-5 text-base font-semibold text-[var(--color-ink)]">{v.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-[var(--color-ink-muted)]">{v.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Ecosystem */}
      <section className="section-pad">
        <div className="container-page">
          <div className="grid items-center gap-8 overflow-hidden rounded-[28px] border border-[var(--color-line)] bg-white lg:grid-cols-2">
            <div className="min-h-[280px] h-full bg-[#F7F7F8]">
              <img src={ecosystemBanner?.image_url || '/assets/photos/banners/hero-ecosystem.webp'} alt={ecosystemBanner?.title || 'Ekosistem Apple'} className="h-full w-full object-cover" loading="lazy" />
            </div>
            <div className="px-6 py-8 sm:px-10 lg:py-12">
              <span className="section-kicker">Apple Ecosystem</span>
              <h2 className="heading-2 text-[var(--color-ink)]">{ecosystemBanner?.subtitle || 'Satu ekosistem, banyak cara untuk produktif.'}</h2>
              <p className="mt-4 body-text max-w-xl">{ecosystemBanner?.description || 'HBSTORE menghadirkan perangkat Apple yang saling melengkapi, dari iPhone hingga MacBook. Kelola katalog, harga, promo, dan pesanan Anda dari satu sistem yang rapi.'}</p>
              <div className="mt-8"><Link to={ecosystemBanner?.cta_link || '/about'} className="btn btn-outline">{ecosystemBanner?.cta_label || 'Tentang HBSTORE'}</Link></div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
