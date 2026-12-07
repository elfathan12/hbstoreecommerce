import { supabase, isSupabaseConfigured } from '../config/supabase'
import { loadDb, saveDb, uid, nowIso } from './localDb'

export async function upsertVariant(payload) {
  const row = {
    ...payload,
    sku: payload.sku && String(payload.sku).trim() ? String(payload.sku).trim() : null,
    color: payload.color || null,
    storage_capacity: payload.storage_capacity || null,
    condition: payload.condition || null,
    battery_health: payload.battery_health === '' || payload.battery_health === undefined || payload.battery_health === null ? null : Number(payload.battery_health),
    ram: payload.ram || null,
    chip: payload.chip || null,
    screen_size: payload.screen_size || null,
    connectivity: payload.connectivity || null,
    price: Math.max(0, Number(payload.price || 0)),
    sale_price: payload.sale_price === '' || payload.sale_price === undefined || payload.sale_price === null ? null : Number(payload.sale_price),
    stock: Math.max(0, Number(payload.stock || 0)),
    updated_at: nowIso(),
  }
  if (!isSupabaseConfigured) {
    const db = loadDb()
    if (row.id) db.product_variants = db.product_variants.map((v) => (v.id === row.id ? { ...v, ...row } : v))
    else {
      row.id = uid('var')
      row.created_at = nowIso()
      db.product_variants.push(row)
    }
    saveDb(db)
    return { data: row, error: null }
  }
  if (row.id) return supabase.from('product_variants').update(row).eq('id', row.id).select().single()
  return supabase.from('product_variants').insert(row).select().single()
}

export async function deleteVariant(id) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    db.product_variants = db.product_variants.filter((v) => v.id !== id)
    saveDb(db)
    return { error: null }
  }
  return supabase.from('product_variants').delete().eq('id', id)
}

export async function upsertProductImage(payload) {
  const row = { ...payload, sort_order: Number(payload.sort_order || 0) }
  if (!isSupabaseConfigured) {
    const db = loadDb()
    if (row.id) db.product_images = db.product_images.map((i) => (i.id === row.id ? { ...i, ...row } : i))
    else {
      row.id = uid('img')
      row.created_at = nowIso()
      db.product_images.push(row)
    }
    saveDb(db)
    return { data: row, error: null }
  }
  if (row.id) return supabase.from('product_images').update(row).eq('id', row.id).select().single()
  return supabase.from('product_images').insert(row).select().single()
}

export async function deleteProductImage(id) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    db.product_images = db.product_images.filter((i) => i.id !== id)
    saveDb(db)
    return { error: null }
  }
  return supabase.from('product_images').delete().eq('id', id)
}
