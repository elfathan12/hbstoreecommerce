import { supabase, isSupabaseConfigured } from '../config/supabase'
import { loadDb, saveDb, uid, nowIso } from './localDb'

export async function listWishlist(userId) {
  if (!isSupabaseConfigured) {
    const db = loadDb();
    const items = db.wishlists.filter((w)=>w.user_id===userId).map((w)=>({ ...w, product: db.products.find((p)=>p.id===w.product_id) || null })).filter((w)=>w.product)
    return { data: items, error: null }
  }
  return supabase.from('wishlists').select('*, product:products(*, category:categories(*), images:product_images(*), variants:product_variants(*))').eq('user_id', userId).order('created_at', { ascending: false })
}

export async function toggleWishlist(userId, productId) {
  if (!isSupabaseConfigured) {
    const db = loadDb(); const idx = db.wishlists.findIndex((w)=>w.user_id===userId && w.product_id===productId)
    if (idx >= 0) { db.wishlists.splice(idx,1); saveDb(db); return { data: { wished: false }, error: null } }
    db.wishlists.push({ id: uid('wish'), user_id: userId, product_id: productId, created_at: nowIso() }); saveDb(db); return { data: { wished: true }, error: null }
  }
  const { data: existing } = await supabase.from('wishlists').select('id').eq('user_id', userId).eq('product_id', productId).maybeSingle()
  if (existing) { await supabase.from('wishlists').delete().eq('id', existing.id); return { data: { wished: false }, error: null } }
  const { error } = await supabase.from('wishlists').insert({ user_id: userId, product_id: productId })
  return { data: { wished: !error }, error }
}
