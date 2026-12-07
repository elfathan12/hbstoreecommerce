export const BUY_NOW_STORAGE_KEY = 'hbstore_buy_now_item'

function defaultStorage() {
  return typeof sessionStorage !== 'undefined' ? sessionStorage : null
}

export function normalizeBuyNowItem(raw) {
  if (!raw?.product_id) return null
  const stock = Math.max(0, Number(raw.stock ?? 0))
  const maxStock = stock > 0 ? stock : 999
  return {
    product_id: raw.product_id,
    variant_id: raw.variant_id || null,
    name: String(raw.name || ''),
    variant_name: raw.variant_name || null,
    price: Math.max(0, Number(raw.price || 0)),
    quantity: Math.max(1, Math.min(Number(raw.quantity || 1), maxStock)),
    stock,
    image_url: raw.image_url || '',
    sku: raw.sku || null,
    slug: raw.slug || '',
  }
}

export function saveBuyNowItem(raw, storage = defaultStorage()) {
  const item = normalizeBuyNowItem(raw)
  if (!item) return null
  try {
    storage?.setItem(BUY_NOW_STORAGE_KEY, JSON.stringify(item))
  } catch {}
  return item
}

export function loadBuyNowItem(storage = defaultStorage()) {
  try {
    const raw = storage?.getItem(BUY_NOW_STORAGE_KEY)
    if (!raw) return null
    return normalizeBuyNowItem(JSON.parse(raw))
  } catch {
    return null
  }
}

export function clearBuyNowItem(storage = defaultStorage()) {
  try {
    storage?.removeItem(BUY_NOW_STORAGE_KEY)
  } catch {}
}

export function startDirectCheckout({ item, profile, navigate, push }) {
  const saved = saveBuyNowItem(item)
  if (!saved) return false
  const target = '/checkout?mode=buy_now'
  if (!profile?.id) {
    push?.({ tone: 'info', message: 'Silakan masuk terlebih dahulu untuk melanjutkan pembelian.' })
    navigate('/login', { state: { from: target, mode: 'buy_now', buyNowItem: saved } })
    return true
  }
  navigate(target, { state: { mode: 'buy_now', buyNowItem: saved } })
  return true
}
