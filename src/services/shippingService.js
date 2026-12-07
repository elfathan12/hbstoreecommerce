import { supabase, isSupabaseConfigured } from '../config/supabase'
import { loadDb, saveDb, uid, nowIso } from './localDb'

const DEFAULT_METHODS = [
  { id: 'ship-regular', code: 'regular', name: 'Reguler', courier: 'Kurir Reguler', eta: '2-4 hari kerja', cost: 25000, sort_order: 1, is_active: true },
  { id: 'ship-express', code: 'express', name: 'Express', courier: 'Kurir Express', eta: '1-2 hari kerja', cost: 50000, sort_order: 2, is_active: true },
  { id: 'ship-pickup', code: 'pickup', name: 'Ambil di Toko', courier: 'Pickup', eta: 'Sesuai jadwal konfirmasi', cost: 0, sort_order: 3, is_active: true },
]

export async function listShippingMethods({ includeInactive = false } = {}) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    const rows = db.shipping_methods?.length ? db.shipping_methods : DEFAULT_METHODS
    let data = [...rows].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    if (!includeInactive) data = data.filter((m) => m.is_active !== false)
    return { data, error: null }
  }
  let q = supabase.from('shipping_methods').select('*').order('sort_order', { ascending: true })
  if (!includeInactive) q = q.eq('is_active', true)
  return q
}

export async function upsertShippingMethod(payload) {
  const row = {
    ...payload,
    code: payload.code || payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    cost: Math.max(0, Number(payload.cost || 0)),
    sort_order: Number(payload.sort_order || 0),
    updated_at: nowIso(),
  }
  if (!isSupabaseConfigured) {
    const db = loadDb()
    db.shipping_methods = db.shipping_methods?.length ? db.shipping_methods : [...DEFAULT_METHODS]
    if (row.id) {
      db.shipping_methods = db.shipping_methods.map((m) => (m.id === row.id ? { ...m, ...row } : m))
    } else {
      row.id = uid('shipm')
      row.created_at = nowIso()
      db.shipping_methods.push(row)
    }
    saveDb(db)
    return { data: row, error: null }
  }
  if (row.id) return supabase.from('shipping_methods').update(row).eq('id', row.id).select().single()
  return supabase.from('shipping_methods').insert(row).select().single()
}

export async function deleteShippingMethod(id) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    db.shipping_methods = (db.shipping_methods || DEFAULT_METHODS).filter((m) => m.id !== id)
    saveDb(db)
    return { error: null }
  }
  return supabase.from('shipping_methods').delete().eq('id', id)
}
