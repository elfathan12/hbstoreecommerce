import { supabase, isSupabaseConfigured } from '../config/supabase'
import { loadDb, saveDb, uid, nowIso } from './localDb'

export async function listPromotions({ includeInactive=false }={}) {
  if (!isSupabaseConfigured) {
    const db = loadDb(); let data=[...db.promotions].sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0)); if(!includeInactive) data=data.filter((p)=>p.is_active); return { data, error:null }
  }
  let q = supabase.from('promotions').select('*').order('created_at', { ascending:false })
  if (!includeInactive) q = q.eq('is_active', true)
  return q
}
export async function upsertPromotion(payload) {
  const row = { ...payload, updated_at: nowIso() }
  if (!isSupabaseConfigured) { const db=loadDb(); if(row.id){db.promotions=db.promotions.map(p=>p.id===row.id?{...p,...row}:p)} else {row.id=uid('promo'); row.created_at=nowIso(); db.promotions.push(row)} saveDb(db); return {data:row,error:null}}
  if (row.id) return supabase.from('promotions').update(row).eq('id', row.id).select().single()
  return supabase.from('promotions').insert(row).select().single()
}
export async function deletePromotion(id){
  if(!isSupabaseConfigured){const db=loadDb(); db.promotions=db.promotions.filter(p=>p.id!==id); saveDb(db); return {error:null}}
  return supabase.from('promotions').delete().eq('id', id)
}
