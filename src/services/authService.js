import { supabase, isSupabaseConfigured } from '../config/supabase'
import { loadDb, saveDb, nowIso } from './localDb'

export async function updateMyProfile(userId, values) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    db.profiles = db.profiles.map((p) =>
      p.id === userId ? { ...p, full_name: values.full_name, phone: values.phone || '', avatar_url: values.avatar_url ?? p.avatar_url, updated_at: nowIso() } : p
    )
    saveDb(db)
    const saved = JSON.parse(localStorage.getItem('hbstore_demo_auth') || 'null')
    if (saved && saved.id === userId) {
      saved.full_name = values.full_name
      saved.phone = values.phone || ''
      localStorage.setItem('hbstore_demo_auth', JSON.stringify(saved))
    }
    return { error: null }
  }
  return supabase
    .from('profiles')
    .update({
      full_name: values.full_name,
      phone: values.phone || null,
      ...(values.avatar_url !== undefined ? { avatar_url: values.avatar_url } : {}),
      updated_at: nowIso(),
    })
    .eq('id', userId)
}

export async function updateMyPassword(newPassword) {
  if (!isSupabaseConfigured) {
    return { error: { message: 'Perubahan password akun demo lokal tidak disimpan ke server. Gunakan Supabase mode untuk fitur penuh.' }, demo: true }
  }
  return supabase.auth.updateUser({ password: newPassword })
}

export async function listUsersAdmin() {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    return {
      data: db.profiles.map((p) => ({
        ...p,
        order_count: db.orders.filter((o) => o.user_id === p.id).length,
      })),
      error: null,
    }
  }
  const { data: profiles, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) return { data: null, error }

  const { data: orders } = await supabase.from('orders').select('id, user_id')
  const countMap = {}
  for (const o of orders || []) countMap[o.user_id] = (countMap[o.user_id] || 0) + 1
  return {
    data: (profiles || []).map((p) => ({ ...p, order_count: countMap[p.id] || 0 })),
    error: null,
  }
}

export async function adminManageUser({ action, user_id, new_password, is_active, role }) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    if (action === 'toggle_active') {
      db.profiles = db.profiles.map((p) => (p.id === user_id ? { ...p, is_active: Boolean(is_active), updated_at: nowIso() } : p))
      saveDb(db)
      return { data: { ok: true }, error: null }
    }
    if (action === 'set_role') {
      db.profiles = db.profiles.map((p) => (p.id === user_id ? { ...p, role, updated_at: nowIso() } : p))
      saveDb(db)
      return { data: { ok: true }, error: null }
    }
    if (action === 'reset_password') {
      return { data: null, error: { message: 'Reset password admin membutuhkan Supabase Edge Function (admin-manage-user).' } }
    }
    return { data: null, error: { message: 'Aksi tidak valid.' } }
  }

  const { data, error } = await supabase.functions.invoke('admin-manage-user', {
    body: { action, user_id, new_password, is_active, role },
  })
  if (error) return { data: null, error: { message: data?.error || error.message || 'Gagal memproses pengguna.' } }
  if (data?.error) return { data: null, error: { message: data.error } }
  return { data, error: null }
}
