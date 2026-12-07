export function formatCurrency(amount) {
  const value = Number(amount || 0)
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatDate(value) {
  if (!value) return '-'
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value))
}

export function formatDateTime(value) {
  if (!value) return '-'
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
}

export function slugify(text = '') {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

export function cn(...classes) {
  return classes.filter(Boolean).join(' ')
}

export function getDiscountPercent(basePrice, salePrice) {
  const base = Number(basePrice)
  const sale = Number(salePrice)
  if (!base || !sale || sale >= base) return 0
  return Math.round(((base - sale) / base) * 100)
}

export function getEffectivePrice(product) {
  const base = Number(product?.base_price || product?.price || 0)
  const sale = Number(product?.sale_price || 0)
  if (sale > 0 && sale < base) return sale
  return base
}

export function calcCartTotals(items = [], discount = 0, shipping = 0) {
  const subtotal = items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0)
  const safeDiscount = Math.min(Number(discount || 0), subtotal)
  const total = Math.max(0, subtotal - safeDiscount + Number(shipping || 0))
  return { subtotal, discount: safeDiscount, shipping: Number(shipping || 0), total }
}

export function truncate(text = '', max = 90) {
  if (text.length <= max) return text
  return text.slice(0, max).trim() + '...'
}
