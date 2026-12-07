import { supabase, isSupabaseConfigured } from '../config/supabase'
import { loadDb, saveDb, uid, nowIso } from './localDb'

export async function listAddresses(userId) {
  if (!isSupabaseConfigured) {
    const db = loadDb();
    return { data: db.addresses.filter((a) => a.user_id === userId).sort((a,b)=> (b.is_default===true)-(a.is_default===true) || new Date(b.created_at)-new Date(a.created_at)), error: null }
  }
  return supabase.from('addresses').select('*').eq('user_id', userId).order('is_default', { ascending: false }).order('created_at', { ascending: false })
}

export async function upsertAddress(userId, payload) {
  const row = { ...payload, user_id: userId, updated_at: nowIso() }
  if (!isSupabaseConfigured) {
    const db = loadDb()
    if (row.is_default) db.addresses.forEach((a)=>{ if (a.user_id===userId) a.is_default=false })
    if (row.id) db.addresses = db.addresses.map((a)=>a.id===row.id?{...a,...row}:a)
    else { row.id = uid('addr'); row.created_at = nowIso(); db.addresses.push(row) }
    saveDb(db); return { data: row, error: null }
  }
  if (row.is_default) await supabase.from('addresses').update({ is_default: false }).eq('user_id', userId)
  if (row.id) return supabase.from('addresses').update(row).eq('id', row.id).select().single()
  return supabase.from('addresses').insert(row).select().single()
}

export async function deleteAddress(id) {
  if (!isSupabaseConfigured) { const db = loadDb(); db.addresses = db.addresses.filter((a)=>a.id!==id); saveDb(db); return { error: null } }
  return supabase.from('addresses').delete().eq('id', id)
}
