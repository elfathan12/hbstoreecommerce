import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

export function SectionHeading({ kicker, title, description, action, align = 'left' }) {
  return (
    <div className={`section-head ${align === 'center' ? 'flex-col items-center text-center' : ''}`}>
      <div className={align === 'center' ? 'max-w-2xl' : 'max-w-2xl'}>
        {kicker && <span className="section-kicker">{kicker}</span>}
        <h2 className="heading-2 text-[var(--color-ink)]">{title}</h2>
        {description && <p className="mt-3 body-text">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function CategoryCard({ category }) {
  const image = category.image_url || '/assets/photos/categories/category-iphone.webp'
  return (
    <Link to={`/products?category=${category.slug}`} className="group card-surface overflow-hidden hover:shadow-[var(--shadow-soft)] transition">
      <div className="aspect-[4/3.8] overflow-hidden bg-[#F7F7F8]">
        <img src={image} alt={category.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]" loading="lazy" />
      </div>
      <div className="flex items-center justify-between gap-4 p-4">
        <div>
          <h3 className="text-base font-semibold text-[var(--color-ink)]">{category.name}</h3>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)] line-clamp-2">{category.description || 'Lihat koleksi produk.'}</p>
        </div>
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-line)] text-[var(--color-ink-muted)] group-hover:border-[#D5D0E4] group-hover:text-[var(--color-accent)]"><ArrowRight size={16} /></span>
      </div>
    </Link>
  )
}

export function BannerCTA({ eyebrow, title, description, primary, secondary, image, imageAlt }) {
  return (
    <div className="relative overflow-hidden rounded-[28px] border border-[var(--color-line)] bg-[#F7F7F8]">
      <div className="grid items-center gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="px-6 py-10 sm:px-10 lg:px-14 lg:py-14">
          {eyebrow && <span className="section-kicker">{eyebrow}</span>}
          <h2 className="heading-2 text-[var(--color-ink)]">{title}</h2>
          {description && <p className="mt-4 max-w-xl body-text">{description}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            {primary}
            {secondary}
          </div>
        </div>
        <div className="min-h-[260px] lg:min-h-[420px]">
          <img src={image} alt={imageAlt || title} className="h-full w-full object-cover" loading="lazy" />
        </div>
      </div>
    </div>
  )
}
