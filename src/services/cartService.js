import { supabase, isSupabaseConfigured } from '../config/supabase'
import { getEffectivePrice } from '../utils/format'

async function getOrCreateCartId(userId) {
  const { data: existing } = await supabase.from('carts').select('id').eq('user_id', userId).maybeSingle()
  if (existing?.id) return existing.id
  const { data: created, error } = await supabase.from('carts').insert({ user_id: userId }).select('id').single()
  if (error) return null
  return created?.id || null
}

export async function fetchUserCartItems(userId) {
  if (!isSupabaseConfigured || !userId) return []
  const cartId = await getOrCreateCartId(userId)
  if (!cartId) return []

  const { data, error } = await supabase
    .from('cart_items')
    .select('id, quantity, is_selected, product_id, variant_id, product:products(*), variant:product_variants(*)')
    .eq('cart_id', cartId)

  if (error || !data) return []

  return data
    .filter((row) => row.product && row.product.is_active)
    .map((row) => {
      const p = row.product
      const v = row.variant
      const price = v
        ? (v.sale_price && Number(v.sale_price) > 0 && Number(v.sale_price) < Number(v.price) ? Number(v.sale_price) : Number(v.price))
        : getEffectivePrice(p)
      const stock = v ? Number(v.stock || 0) : Number(p.stock || 0)
      return {
        cart_item_id: row.id,
        product_id: p.id,
        variant_id: v?.id || null,
        name: p.name,
        variant_name: v?.variant_name || null,
        price,
        quantity: Math.max(1, Math.min(Number(row.quantity || 1), stock || 999)),
        stock,
        selected: row.is_selected !== false,
        image_url: p.main_image_url || '',
        sku: v?.sku || p.sku || null,
        slug: p.slug,
      }
    })
}

export async function syncCartItemsToServer(userId, items = []) {
  if (!isSupabaseConfigured || !userId) return
  const cartId = await getOrCreateCartId(userId)
  if (!cartId) return

  await supabase.from('cart_items').delete().eq('cart_id', cartId)
  if (!items.length) return

  const rows = items.map((i) => ({
    cart_id: cartId,
    product_id: i.product_id,
    variant_id: i.variant_id || null,
    quantity: Math.max(1, Number(i.quantity || 1)),
    is_selected: i.selected !== false,
  }))
  await supabase.from('cart_items').insert(rows)
}
