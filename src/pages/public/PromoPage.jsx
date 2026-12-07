import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listProducts } from '../../services/productService'
import { listPromotions } from '../../services/promoService'
import { listBanners } from '../../services/bannerService'
import ProductCard from '../../components/product/ProductCard'
import { PageLoading, EmptyState } from '../../components/common/States'
import { BannerCTA } from '../../components/common/Sections'

export default function PromoPage() {
  const [loading, setLoading] = useState(true)
  const [promos, setPromos] = useState([])
  const [products, setProducts] = useState([])
  const [promoBanner, setPromoBanner] = useState(null)

  useEffect(() => {
    let mounted = true
    Promise.all([
      listPromotions(),
      listProducts({ onSale: true, sort: 'newest', limit: 12 }),
      listBanners({ placement: 'promo' }),
    ]).then(([pr, pd, bn]) => {
      if (!mounted) return
      setPromos(pr.data || [])
      setProducts((pd.data || []).filter((p) => Number(p.sale_price) > 0 && Number(p.sale_price) < Number(p.base_price)))
      setPromoBanner((bn.data || [])[0] || null)
      setLoading(false)
    })
    return () => { mounted = false }
  }, [])

  return (
    <div>
      <section className="border-b border-[var(--color-line)] bg-[#F7F7F8]">
        <div className="container-page py-12 sm:py-16">
          <span className="section-kicker">Promo</span>
          <h1 className="heading-1 text-[var(--color-ink)]">Penawaran spesial HBSTORE</h1>
          <p className="mt-3 max-w-2xl body-text">Temukan promo aktif dan produk Apple pilihan dengan harga terbaik. Promo dikelola langsung oleh admin.</p>
        </div>
      </section>

      <div className="container-page section-pad space-y-10">
        <BannerCTA
          eyebrow="Penawaran Terbatas"
          title={promoBanner?.title || 'Saatnya upgrade perangkat Apple Anda.'}
          description={promoBanner?.subtitle || 'Cek produk dengan harga promo dan kode voucher aktif yang tersedia di HBSTORE.'}
          primary={<Link to={promoBanner?.cta_link || '/products'} className="btn btn-primary">{promoBanner?.cta_label || 'Belanja Sekarang'}</Link>}
          secondary={<Link to="/contact" className="btn btn-outline">Tanya Admin</Link>}
          image={promoBanner?.image_url || '/assets/photos/banners/promo-banner.webp'}
          imageAlt={promoBanner?.title || 'Promo HBSTORE'}
        />

        {loading ? <PageLoading /> : (
          <>
            <section>
              <div className="section-head">
                <div>
                  <span className="section-kicker">Voucher / Kampanye</span>
                  <h2 className="heading-2 text-[var(--color-ink)]">Promo aktif</h2>
                </div>
              </div>
              {promos.length ? (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {promos.map((promo) => (
                    <div key={promo.id} className="card-surface p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-accent)]">{promo.type || 'Promo'}</p>
                          <h3 className="mt-2 text-lg font-semibold text-[var(--color-ink)]">{promo.name}</h3>
                        </div>
                        {promo.code && <span className="rounded-lg bg-[var(--color-bg-soft)] border border-[var(--color-line)] px-3 py-2 font-mono text-sm font-semibold text-[var(--color-ink)]">{promo.code}</span>}
                      </div>
                      <p className="mt-3 text-sm leading-7 text-[var(--color-ink-muted)]">
                        {promo.discount_percent ? `Diskon ${Number(promo.discount_percent)}%. ` : ''}
                        {promo.discount_amount ? `Potongan Rp ${Number(promo.discount_amount).toLocaleString('id-ID')}. ` : ''}
                        {promo.min_purchase ? `Min. belanja Rp ${Number(promo.min_purchase).toLocaleString('id-ID')}.` : 'Syarat berlaku sesuai ketentuan promo.'}
                      </p>
                      {(promo.starts_at || promo.ends_at) && (
                        <p className="mt-4 text-xs text-[var(--color-ink-faint)]">Periode: {promo.starts_at ? new Date(promo.starts_at).toLocaleDateString('id-ID') : '-'} – {promo.ends_at ? new Date(promo.ends_at).toLocaleDateString('id-ID') : '-'}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="Belum ada promo aktif" description="Saat admin menambahkan promo atau voucher, informasi akan tampil di sini." />
              )}
            </section>

            <section>
              <div className="section-head">
                <div>
                  <span className="section-kicker">Produk Promo</span>
                  <h2 className="heading-2 text-[var(--color-ink)]">Produk dengan harga spesial</h2>
                </div>
              </div>
              {products.length ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
              ) : (
                <EmptyState title="Belum ada produk promo" description="Produk dengan harga promo akan muncul otomatis ketika admin mengatur harga promo." action={<Link to="/products" className="btn btn-outline">Lihat Semua Produk</Link>} />
              )}
            </section>
          </>
        )}
      </div>
    </div>
  )
}
