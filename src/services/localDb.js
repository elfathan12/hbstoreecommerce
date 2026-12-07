import { isSupabaseConfigured } from '../config/supabase'

const KEY = 'hbstore_demo_db_v1'

const baseDb = () => ({
  profiles: [
    { id: 'demo-admin', username: 'admin', full_name: 'Admin HBSTORE', role: 'admin', phone: '', is_active: true, created_at: new Date().toISOString() },
    { id: 'demo-user', username: 'pelanggan', full_name: 'Pelanggan Demo', role: 'user', phone: '', is_active: true, created_at: new Date().toISOString() },
  ],
  categories: [],
  products: [],
  product_images: [],
  product_variants: [],
  addresses: [],
  carts: [],
  cart_items: [],
  orders: [],
  order_items: [],
  payments: [],
  shipments: [],
  order_status_history: [],
  wishlists: [],
  promotions: [],
  contact_messages: [],
  banners: [],
  store_settings: [],
})

export function loadDb() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) { const db = baseDb(); localStorage.setItem(KEY, JSON.stringify(db)); return db }
    return { ...baseDb(), ...JSON.parse(raw) }
  } catch {
    const db = baseDb(); localStorage.setItem(KEY, JSON.stringify(db)); return db
  }
}
export function saveDb(db) { localStorage.setItem(KEY, JSON.stringify(db)); return db }
export function uid(prefix = 'id') { return `${prefix}_${Math.random().toString(36).slice(2,10)}${Date.now().toString(36).slice(-6)}` }
export function nowIso() { return new Date().toISOString() }
export function demoMode() { return !isSupabaseConfigured }

export function makeOrderNumber() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth()+1).padStart(2,'0')
  const day = String(d.getDate()).padStart(2,'0')
  const rand = Math.random().toString(36).slice(2,7).toUpperCase()
  return `HB-${y}${m}${day}-${rand}`
}

