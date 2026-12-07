import { supabase, isSupabaseConfigured } from '../config/supabase'
import { loadDb, saveDb, uid, nowIso } from './localDb'
import { slugify, getEffectivePrice } from '../utils/format'

function attachRelations(db, product) {
  if (!product) return null
  const category = db.categories.find((c) => c.id === product.category_id) || null
  const images = db.product_images.filter((i) => i.product_id === product.id).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
  const variants = db.product_variants.filter((v) => v.product_id === product.id && v.is_active !== false)
  return { ...product, category, images, variants }
}

function normalizeProductPayload(payload) {
  const row = {
    ...payload,
    slug: payload.slug ? slugify(payload.slug) : slugify(payload.name),
    brand: payload.brand || 'Apple',
    model: payload.model || null,
    condition: payload.condition || null,
    storage_capacity: payload.storage_capacity || null,
    color: payload.color || null,
    category_id: payload.category_id ? payload.category_id : null,
    sku: payload.sku && String(payload.sku).trim() ? String(payload.sku).trim() : null,
    sale_price: payload.sale_price === '' || payload.sale_price === undefined || payload.sale_price === null ? null : Number(payload.sale_price),
    battery_health: payload.battery_health === '' || payload.battery_health === undefined || payload.battery_health === null ? null : Number(payload.battery_health),
    base_price: Math.max(0, Number(payload.base_price || 0)),
    stock: Math.max(0, Number(payload.stock || 0)),
    specifications: payload.specifications && typeof payload.specifications === 'object' ? payload.specifications : {},
    updated_at: nowIso(),
  }
  return row
}

export async function listProducts({ includeInactive = false, categoryId, categorySlug, featured, onSale, limit, search, sort = 'newest' } = {}) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    let data = db.products.map((p) => attachRelations(db, p))
    if (!includeInactive) data = data.filter((p) => p.is_active)
    if (categoryId) data = data.filter((p) => p.category_id === categoryId)
    if (categorySlug) data = data.filter((p) => p.category?.slug === categorySlug)
    if (featured) data = data.filter((p) => p.is_featured)
    if (onSale) data = data.filter((p) => Number(p.sale_price) > 0 && Number(p.sale_price) < Number(p.base_price))
    if (search) {
      const q = search.toLowerCase()
      data = data.filter((p) =>
        [p.name, p.model, p.sku, p.short_description, p.description, p.category?.name, ...(p.variants || []).map((v) => `${v.variant_name} ${v.color || ''} ${v.storage_capacity || ''}`)]
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
    }
    if (sort === 'price_asc') data.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b))
    else if (sort === 'price_desc') data.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a))
    else if (sort === 'name_asc') data.sort((a, b) => a.name.localeCompare(b.name))
    else data.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
    if (limit) data = data.slice(0, limit)
    return { data, error: null }
  }

  let resolvedCategoryId = categoryId
  if (!resolvedCategoryId && categorySlug) {
    const { data: cat } = await supabase.from('categories').select('id').eq('slug', categorySlug).maybeSingle()
    if (!cat?.id) return { data: [], error: null }
    resolvedCategoryId = cat.id
  }

  let q = supabase.from('products').select('*, category:categories(*), images:product_images(*), variants:product_variants(*)')
  if (!includeInactive) q = q.eq('is_active', true)
  if (resolvedCategoryId) q = q.eq('category_id', resolvedCategoryId)
  if (featured) q = q.eq('is_featured', true)
  if (onSale) q = q.not('sale_price', 'is', null)
  if (search) {
    const safe = search.replace(/[%_,]/g, ' ').trim()
    if (safe) q = q.or(`name.ilike.%${safe}%,short_description.ilike.%${safe}%,description.ilike.%${safe}%,model.ilike.%${safe}%,sku.ilike.%${safe}%`)
  }
  if (sort === 'price_asc') q = q.order('base_price', { ascending: true })
  else if (sort === 'price_desc') q = q.order('base_price', { ascending: false })
  else if (sort === 'name_asc') q = q.order('name', { ascending: true })
  else q = q.order('created_at', { ascending: false })
  if (limit) q = q.limit(limit)

  const res = await q
  if (res.data) {
    res.data = res.data.map((p) => ({
      ...p,
      images: (p.images || []).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)),
      variants: includeInactive ? (p.variants || []) : (p.variants || []).filter((v) => v.is_active !== false),
    }))
    if (onSale) {
      res.data = res.data.filter((p) => Number(p.sale_price) > 0 && Number(p.sale_price) < Number(p.base_price))
    }
    if (sort === 'price_asc') res.data.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b))
    else if (sort === 'price_desc') res.data.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a))
  }
  return res
}

export async function getProductBySlug(slug) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    const p = db.products.find((x) => x.slug === slug)
    return { data: attachRelations(db, p), error: p ? null : { message: 'Produk tidak ditemukan.' } }
  }
  const { data, error } = await supabase
    .from('products')
    .select('*, category:categories(*), images:product_images(*), variants:product_variants(*)')
    .eq('slug', slug)
    .maybeSingle()

  if (data) {
    data.images = (data.images || []).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    data.variants = (data.variants || []).filter((v) => v.is_active !== false)
  }
  return { data, error }
}

export async function upsertProduct(payload) {
  const row = normalizeProductPayload(payload)
  if (!isSupabaseConfigured) {
    const db = loadDb()
    if (row.id) db.products = db.products.map((p) => (p.id === row.id ? { ...p, ...row } : p))
    else {
      row.id = uid('prd')
      row.created_at = nowIso()
      db.products.push(row)
    }
    saveDb(db)
    return { data: attachRelations(db, row), error: null }
  }
  if (row.id) {
    return supabase
      .from('products')
      .update(row)
      .eq('id', row.id)
      .select('*, category:categories(*), images:product_images(*), variants:product_variants(*)')
      .single()
  }
  return supabase
    .from('products')
    .insert(row)
    .select('*, category:categories(*), images:product_images(*), variants:product_variants(*)')
    .single()
}

export async function deleteProduct(id) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    db.products = db.products.filter((p) => p.id !== id)
    db.product_images = db.product_images.filter((i) => i.product_id !== id)
    db.product_variants = db.product_variants.filter((v) => v.product_id !== id)
    saveDb(db)
    return { error: null }
  }
  return supabase.from('products').delete().eq('id', id)
}
