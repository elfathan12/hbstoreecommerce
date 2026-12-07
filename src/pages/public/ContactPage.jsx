import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Mail, Phone, MapPin } from 'lucide-react'
import { contactSchema } from '../../schemas'
import { submitContactMessage } from '../../services/messageService'
import { listBanners } from '../../services/bannerService'
import { useSettingsStore } from '../../stores/settingsStore'
import { useToastStore } from '../../stores/cartStore'

function InstagramIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  )
}

export default function ContactPage() {
  const settings = useSettingsStore((s) => s.settings)
  const push = useToastStore((s) => s.push)
  const [contactBanner, setContactBanner] = useState(null)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(contactSchema), defaultValues: { name: '', contact_info: '', subject: '', message: '' } })

  useEffect(() => {
    let mounted = true
    listBanners({ placement: 'contact' }).then((r) => { if (mounted) setContactBanner((r.data || [])[0] || null) })
    return () => { mounted = false }
  }, [])

  const onSubmit = async (values) => {
    const { error } = await submitContactMessage(values)
    if (error) { push({ tone: 'error', message: error.message || 'Gagal mengirim pesan.' }); return }
    push({ tone: 'success', message: 'Pesan Anda berhasil dikirim.' })
    reset()
  }

  const waNumber = (settings.whatsapp || '0821-8806-1152').replace(/[^0-9]/g, '')
  const waLink = `https://wa.me/${waNumber.startsWith('0') ? '62' + waNumber.slice(1) : waNumber}`
  const igUrl = settings.instagram_url || 'https://www.instagram.com/hbstore.apple/'
  const igHandle = (() => {
    try {
      const name = new URL(igUrl).pathname.replace(/\/+$/, '').split('/').filter(Boolean).pop()
      return name ? `@${name}` : '@hbstore.apple'
    } catch {
      return '@hbstore.apple'
    }
  })()

  const cards = [
    { icon: Phone, label: 'WhatsApp / Telepon', value: settings.whatsapp || '0821-8806-1152', href: waLink, external: true },
    { icon: Mail, label: 'Email', value: settings.email || 'rafifalfathan12@gmail.com', href: `mailto:${settings.email || 'rafifalfathan12@gmail.com'}` },
    { icon: MapPin, label: 'Alamat', value: settings.address || 'Jl. Kenanga Sari, Medan Selayang, Medan' },
    { icon: InstagramIcon, label: 'Instagram', value: igHandle, href: igUrl, external: true },
  ]

  return (
    <div>
      <section className="ambient-band border-b border-[rgba(23,23,23,0.07)]">
        <div className="container-page py-12 sm:py-16 stagger-appear">
          <span className="section-kicker">Kontak</span>
          <h1 className="heading-1 text-[var(--color-ink)]">Hubungi HBSTORE</h1>
          <p className="mt-3 max-w-2xl body-text">Ada pertanyaan soal produk, ketersediaan unit baru/second, atau pesanan? Hubungi kami lewat WhatsApp, email, atau kirim pesan melalui form.</p>
        </div>
      </section>

      <div className="container-page section-pad">
        <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
          <div>
            <div className="grid gap-4 sm:grid-cols-2">
              {cards.map((c) => {
                const Icon = c.icon
                const inner = (
                  <>
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"><Icon size={18} /></div>
                    <p className="mt-4 text-sm font-semibold text-[var(--color-ink)]">{c.label}</p>
                    <p className="mt-2 text-sm leading-7 text-[var(--color-ink-muted)] break-words">{c.value}</p>
                  </>
                )
                return c.href ? (
                  <a key={c.label} href={c.href} target={c.external ? '_blank' : undefined} rel={c.external ? 'noopener noreferrer' : undefined} className="group card-surface card-hover block p-5">
                    {inner}
                  </a>
                ) : (
                  <div key={c.label} className="group card-surface card-hover p-5">{inner}</div>
                )
              })}
            </div>
            <div data-reveal className="hero-glass-frame mt-6 overflow-hidden rounded-[24px] p-2">
              <img src={contactBanner?.image_url || '/assets/photos/banners/about-banner.webp'} alt={contactBanner?.title || 'HBSTORE support'} className="h-full w-full rounded-[16px] object-cover max-h-[320px]" loading="lazy" />
            </div>
          </div>

          <div data-reveal className="glass-float p-6 sm:p-8">
            <h2 className="text-xl font-semibold text-[var(--color-ink)]">Kirim Pesan</h2>
            <p className="mt-2 text-sm leading-7 text-[var(--color-ink-muted)]">Isi form di bawah ini. Pesan akan masuk ke dashboard admin.</p>
            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5">
              <div>
                <label className="field-label">Nama</label>
                <input className={`input-field ${errors.name ? 'input-error' : ''}`} placeholder="Nama Anda" {...register('name')} />
                {errors.name && <p className="field-error">{errors.name.message}</p>}
              </div>
              <div>
                <label className="field-label">Email / WhatsApp</label>
                <input className={`input-field ${errors.contact_info ? 'input-error' : ''}`} placeholder="Kontak yang bisa dihubungi" {...register('contact_info')} />
                {errors.contact_info && <p className="field-error">{errors.contact_info.message}</p>}
              </div>
              <div>
                <label className="field-label">Subjek</label>
                <input className={`input-field ${errors.subject ? 'input-error' : ''}`} placeholder="Subjek pesan" {...register('subject')} />
                {errors.subject && <p className="field-error">{errors.subject.message}</p>}
              </div>
              <div>
                <label className="field-label">Pesan</label>
                <textarea className={`input-field ${errors.message ? 'input-error' : ''}`} placeholder="Tulis pesan Anda..." {...register('message')} />
                {errors.message && <p className="field-error">{errors.message.message}</p>}
              </div>
              <button type="submit" disabled={isSubmitting} className="btn btn-primary">{isSubmitting ? 'Mengirim...' : 'Kirim Pesan'}</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
