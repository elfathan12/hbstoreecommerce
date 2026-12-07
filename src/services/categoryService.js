import { supabase, isSupabaseConfigured } from '../config/supabase'
import { loadDb, saveDb, uid, nowIso } from './localDb'
import { slugify } from '../utils/format'

export async function listCategories({ includeInactive = false } = {}) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    let data = [...db.categories].sort((a,b) => (a.sort_order||0)-(b.sort_order||0))
    if (!includeInactive) data = data.filter((c) => c.is_active)
    return { data, error: null }
  }
  let q = supabase.from('categories').select('*').order('sort_order', { ascending: true })
  if (!includeInactive) q = q.eq('is_active', true)
  return q
}

export async function upsertCategory(payload) {
  const row = { ...payload, slug: payload.slug || slugify(payload.name), updated_at: nowIso() }
  if (!isSupabaseConfigured) {
    const db = loadDb()
    if (row.id) {
      db.categories = db.categories.map((c) => c.id === row.id ? { ...c, ...row } : c)
    } else {
      row.id = uid('cat'); row.created_at = nowIso(); db.categories.push(row)
    }
    saveDb(db); return { data: row, error: null }
  }
  if (row.id) return supabase.from('categories').update(row).eq('id', row.id).select().single()
  return supabase.from('categories').insert(row).select().single()
}

export async function deleteCategory(id) {
  if (!isSupabaseConfigured) {
    const db = loadDb(); db.categories = db.categories.filter((c) => c.id !== id); saveDb(db); return { error: null }
  }
  return supabase.from('categories').delete().eq('id', id)
}
