import { supabase, isSupabaseConfigured } from '../config/supabase'
import { loadDb, saveDb, uid, nowIso } from './localDb'

export async function submitContactMessage(payload) {
  if (!isSupabaseConfigured) {
    const db = loadDb(); const row = { id: uid('msg'), status: 'new', created_at: nowIso(), ...payload }; db.contact_messages.push(row); saveDb(db); return { data: row, error: null }
  }
  return supabase.from('contact_messages').insert(payload).select().single()
}

export async function listMessages() {
  if (!isSupabaseConfigured) {
    const db = loadDb(); return { data: [...db.contact_messages].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)), error: null }
  }
  return supabase.from('contact_messages').select('*').order('created_at', { ascending: false })
}

export async function updateMessageStatus(id, status) {
  if (!isSupabaseConfigured) { const db = loadDb(); db.contact_messages = db.contact_messages.map((m)=>m.id===id?{...m,status}:m); saveDb(db); return { error: null } }
  return supabase.from('contact_messages').update({ status }).eq('id', id)
}
