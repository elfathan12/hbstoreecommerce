import { supabase, isSupabaseConfigured } from '../config/supabase'
import { getEffectivePrice } from '../utils/format'

export function getCartItemKey(item) {
  return `${item.product_id}__${item.variant_id || 'base'}`
}

async function getExistingCartId(userId) {
  const { data, error } = await supabase.from('carts').select('id').eq('user_id', userId).maybeSingle()
  if (error) {
    console.error('[cartService] Failed to read cart:', error)
    return { cartId: null, error }
  }
  return { cartId: data?.id || null, error: null }
}

async function getOrCreateCartId(userId) {
  const existing = await getExistingCartId(userId)
  if (existing.error || existing.cartId) return existing

  const { data: created, error: insertErr } = await supabase
    .from('carts')
    .insert({ user_id: userId })
    .select('id')
    .single()

  if (insertErr) {
    // Handle concurrent cart row creation (unique violation 23505)
    const retried = await getExistingCartId(userId)
    if (retried.cartId) return { cartId: retried.cartId, error: null }
    console.error('[cartService] Failed to create cart:', insertErr)
    return { cartId: null, error: insertErr }
  }

  return { cartId: created?.id || null, error: null }
}

export async function fetchUserCartItems(userId) {
  if (!isSupabaseConfigured || !userId) return { data: [], error: null }

  const { cartId, error: cartErr } = await getExistingCartId(userId)
  if (cartErr) return { data: null, error: cartErr }
  if (!cartId) return { data: [], error: null }

  const { data, error } = await supabase
    .from('cart_items')
    .select('id, quantity, is_selected, product_id, variant_id, product:products(*), variant:product_variants(*)')
    .eq('cart_id', cartId)
    .order('created_at', { ascending: true })

  if (error || !data) {
    if (error) console.error('[cartService] Failed to fetch cart_items:', error)
    return { data: null, error: error || new Error('Gagal memuat keranjang.') }
  }

  const seenKeys = new Set()
  const idsToCleanup = []
  const mappedItems = []

  for (const row of data) {
    const p = row.product
    const v = row.variant
    if (!p || !p.is_active || (row.variant_id && (!v || v.is_active === false))) {
      idsToCleanup.push(row.id)
      continue
    }

    const key = getCartItemKey(row)
    if (seenKeys.has(key)) {
      idsToCleanup.push(row.id)
      continue
    }
    seenKeys.add(key)

    const price = v
      ? (v.sale_price && Number(v.sale_price) > 0 && Number(v.sale_price) < Number(v.price) ? Number(v.sale_price) : Number(v.price))
      : getEffectivePrice(p)
    const stock = v ? Number(v.stock || 0) : Number(p.stock || 0)

    mappedItems.push({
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
    })
  }

  if (idsToCleanup.length > 0) {
    const { error: cleanErr } = await supabase
      .from('cart_items')
      .delete()
      .eq('cart_id', cartId)
      .in('id', idsToCleanup)
    if (cleanErr) console.error('[cartService] Failed to cleanup stale/duplicate cart items:', cleanErr)
  }

  return { data: mappedItems, error: null }
}

export async function upsertServerCartItem(userId, item) {
  if (!isSupabaseConfigured || !userId || !item?.product_id) return { error: null }

  const { cartId, error: cartErr } = await getOrCreateCartId(userId)
  if (cartErr || !cartId) return { error: cartErr || new Error('Cart ID unavailable') }

  let matchQuery = supabase
    .from('cart_items')
    .select('id')
    .eq('cart_id', cartId)
    .eq('product_id', item.product_id)

  matchQuery = item.variant_id ? matchQuery.eq('variant_id', item.variant_id) : matchQuery.is('variant_id', null)
  const { data: existingRows, error: findErr } = await matchQuery
  if (findErr) {
    console.error('[cartService] Failed to lookup cart item:', findErr)
    return { error: findErr }
  }

  const payload = {
    quantity: Math.max(1, Number(item.quantity || 1)),
    is_selected: item.selected !== false,
  }

  if (existingRows?.length > 0) {
    const [primary, ...duplicates] = existingRows
    const { error: updErr } = await supabase
      .from('cart_items')
      .update(payload)
      .eq('id', primary.id)
      .eq('cart_id', cartId)

    if (updErr) {
      console.error('[cartService] Failed to update cart item:', updErr)
      return { error: updErr }
    }

    if (duplicates.length > 0) {
      const { error: dupErr } = await supabase
        .from('cart_items')
        .delete()
        .eq('cart_id', cartId)
        .in('id', duplicates.map((d) => d.id))
      if (dupErr) console.error('[cartService] Failed to remove duplicate cart rows:', dupErr)
    }

    return { error: null, cart_item_id: primary.id }
  }

  const { data: inserted, error: insErr } = await supabase
    .from('cart_items')
    .insert({
      cart_id: cartId,
      product_id: item.product_id,
      variant_id: item.variant_id || null,
      ...payload,
    })
    .select('id')
    .single()

  if (insErr) {
    console.error('[cartService] Failed to insert cart item:', insErr)
    return { error: insErr }
  }

  return { error: null, cart_item_id: inserted?.id || null }
}

export async function updateAllServerCartSelection(userId, selected) {
  if (!isSupabaseConfigured || !userId) return { error: null }

  const { cartId, error: cartErr } = await getExistingCartId(userId)
  if (cartErr || !cartId) return { error: cartErr || null }

  const { error } = await supabase
    .from('cart_items')
    .update({ is_selected: Boolean(selected) })
    .eq('cart_id', cartId)

  if (error) console.error('[cartService] Failed to update cart selection:', error)
  return { error: error || null }
}

export async function deleteServerCartItem(userId, item) {
  if (!isSupabaseConfigured || !userId || !item?.product_id) return { error: null }

  const { cartId, error: cartErr } = await getExistingCartId(userId)
  if (cartErr || !cartId) return { error: cartErr || null }

  let delQuery = supabase
    .from('cart_items')
    .delete()
    .eq('cart_id', cartId)
    .eq('product_id', item.product_id)

  delQuery = item.variant_id ? delQuery.eq('variant_id', item.variant_id) : delQuery.is('variant_id', null)
  const { error } = await delQuery
  if (error) console.error('[cartService] Failed to delete cart item:', error)
  return { error: error || null }
}

export async function deleteSelectedServerCartItems(userId, removedItems = [], remainingItems = []) {
  if (!isSupabaseConfigured || !userId) return { error: null }

  const { cartId, error: cartErr } = await getExistingCartId(userId)
  if (cartErr || !cartId) return { error: cartErr || null }

  if (remainingItems.length === 0) {
    const { error } = await supabase.from('cart_items').delete().eq('cart_id', cartId)
    if (error) console.error('[cartService] Failed to clear selected items:', error)
    return { error: error || null }
  }

  const { error: selErr } = await supabase
    .from('cart_items')
    .delete()
    .eq('cart_id', cartId)
    .eq('is_selected', true)

  if (selErr) {
    console.error('[cartService] Failed to delete selected cart items:', selErr)
    return { error: selErr }
  }

  for (const item of removedItems) {
    const { error: itemErr } = await deleteServerCartItem(userId, item)
    if (itemErr) return { error: itemErr }
  }

  return { error: null }
}

export async function clearServerCart(userId) {
  if (!isSupabaseConfigured || !userId) return { error: null }

  const { cartId, error: cartErr } = await getExistingCartId(userId)
  if (cartErr || !cartId) return { error: cartErr || null }

  const { error } = await supabase.from('cart_items').delete().eq('cart_id', cartId)
  if (error) console.error('[cartService] Failed to clear cart:', error)
  return { error: error || null }
}

export async function syncCartItemsToServer(userId, items = []) {
  if (!isSupabaseConfigured || !userId) return { error: null }
  if (!items.length) return clearServerCart(userId)

  const { cartId, error: cartErr } = await getOrCreateCartId(userId)
  if (cartErr || !cartId) return { error: cartErr || new Error('Cart ID unavailable') }

  const deduped = []
  const seen = new Set()
  for (const item of items) {
    if (!item?.product_id) continue
    const key = getCartItemKey(item)
    if (seen.has(key)) continue
    seen.add(key)
    deduped.push({
      cart_id: cartId,
      product_id: item.product_id,
      variant_id: item.variant_id || null,
      quantity: Math.max(1, Number(item.quantity || 1)),
      is_selected: item.selected !== false,
    })
  }

  const { error: delErr } = await supabase.from('cart_items').delete().eq('cart_id', cartId)
  if (delErr) {
    console.error('[cartService] Failed to clear cart during sync:', delErr)
    return { error: delErr }
  }

  if (!deduped.length) return { error: null }

  const { error: insErr } = await supabase.from('cart_items').insert(deduped)
  if (insErr) {
    console.error('[cartService] Failed to insert cart items during sync:', insErr)
    return { error: insErr }
  }

  return { error: null }
}
