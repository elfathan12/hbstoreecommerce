import { supabase, isSupabaseConfigured } from '../config/supabase'
import { loadDb, saveDb, uid, nowIso } from './localDb'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const isUuid = (v) => typeof v === 'string' && UUID_RE.test(v)

const DEFAULT_BANNERS = [
  {
    id: 'default-hero-iphone-18',
    title: 'iPhone 18 Pro. Beyond Smart.',
    subtitle: 'Rasakan performa generasi terbaru dengan desain titanium premium dan kamera paling canggih di kelasnya.',
    image_url: '/assets/banners/iphone-18.svg',
    mobile_image_url: '/assets/banners/iphone-18.svg',
    cta_label: 'Lihat Koleksi',
    cta_link: '/products?category=iphone',
    sort_order: 0,
    is_active: true,
    placement: 'home_hero',
  },
  {
    id: 'default-promo',
    title: 'Upgrade perangkat Apple Anda dengan penawaran terbaik.',
    subtitle: 'Pantau promo aktif, voucher, dan produk pilihan yang dikelola langsung dari dashboard HBSTORE.',
    image_url: '/assets/photos/banners/promo-banner.webp',
    mobile_image_url: '/assets/photos/banners/promo-banner.webp',
    cta_label: 'Lihat Promo',
    cta_link: '/promo',
    sort_order: 1,
    is_active: true,
    placement: 'promo',
  },
  {
    id: 'default-ecosystem',
    title: 'Apple Ecosystem',
    subtitle: 'Satu ekosistem, banyak cara untuk produktif.',
    image_url: '/assets/photos/banners/hero-ecosystem.webp',
    mobile_image_url: '/assets/photos/banners/hero-ecosystem-mobile.webp',
    cta_label: 'Tentang HBSTORE',
    cta_link: '/about',
    sort_order: 2,
    is_active: true,
    placement: 'ecosystem',
  },
  {
    id: 'default-contact',
    title: 'Dukungan HBSTORE',
    subtitle: 'Kami siap membantu kebutuhan produk Apple Anda.',
    image_url: '/assets/photos/banners/about-banner.webp',
    mobile_image_url: '/assets/photos/banners/about-banner.webp',
    cta_label: 'Hubungi Kami',
    cta_link: '/contact',
    sort_order: 3,
    is_active: true,
    placement: 'contact',
  },
  {
    id: 'default-auth',
    title: 'HBSTORE',
    subtitle: 'Masuk dan kelola belanja Apple Anda dengan mudah.',
    image_url: '/assets/photos/banners/hero-macbook.webp',
    mobile_image_url: '/assets/photos/banners/hero-macbook.webp',
    cta_label: 'Lihat Produk',
    cta_link: '/products',
    sort_order: 4,
    is_active: true,
    placement: 'auth',
  },
]

function withDefaults(data = [], { placement, includeInactive = false } = {}) {
  let defaults = [...DEFAULT_BANNERS]
  if (!includeInactive) defaults = defaults.filter((b) => b.is_active !== false)
  if (placement) defaults = defaults.filter((b) => b.placement === placement)
  const existingPlacements = new Set((data || []).map((b) => b.placement))
  const merged = [...(data || [])]
  for (const d of defaults) {
    if (!existingPlacements.has(d.placement)) merged.push(d)
  }
  return merged.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
}

export async function listBanners({ placement, includeInactive = false } = {}) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    let data = [...(db.banners || [])].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    if (!includeInactive) data = data.filter((b) => b.is_active !== false)
    if (placement) data = data.filter((b) => b.placement === placement)
    return { data: withDefaults(data, { placement, includeInactive }), error: null }
  }
  let q = supabase.from('banners').select('*').order('sort_order', { ascending: true })
  if (!includeInactive) q = q.eq('is_active', true)
  if (placement) q = q.eq('placement', placement)
  const res = await q
  if (res.error) return { data: withDefaults([], { placement, includeInactive }), error: res.error }
  return { data: withDefaults(res.data || [], { placement, includeInactive }), error: null }
}

export async function upsertBanner(payload) {
  const row = { ...payload, updated_at: nowIso() }
  if (!isSupabaseConfigured) {
    const db = loadDb()
    db.banners = db.banners || []
    if (row.id) {
      db.banners = db.banners.map((b) => (b.id === row.id ? { ...b, ...row } : b))
    } else {
      row.id = uid('bnr')
      row.created_at = nowIso()
      db.banners.push(row)
    }
    saveDb(db)
    return { data: row, error: null }
  }
  const id = row.id
  const canUpdate = isUuid(id)
  if (!canUpdate) delete row.id
  if (canUpdate) return supabase.from('banners').update(row).eq('id', id).select().single()
  return supabase.from('banners').insert(row).select().single()
}

export async function deleteBanner(id) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    db.banners = (db.banners || []).filter((b) => b.id !== id)
    saveDb(db)
    return { error: null }
  }
  return supabase.from('banners').delete().eq('id', id)
}
