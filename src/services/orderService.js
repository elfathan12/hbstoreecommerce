import { supabase, isSupabaseConfigured } from '../config/supabase'
import { loadDb, saveDb, uid, nowIso } from './localDb'
import { uploadPrivateFile } from './storageService'
import { syncCartItemsToServer } from './cartService'
import { useCartStore } from '../stores/cartStore'

export async function listOrders({ userId, status } = {}) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    let data = [...db.orders]
    if (userId) data = data.filter((o) => o.user_id === userId)
    if (status) data = data.filter((o) => o.status === status)
    data.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    data = data.map((o) => ({
      ...o,
      items: db.order_items.filter((i) => i.order_id === o.id),
      payment: db.payments.find((p) => p.order_id === o.id) || null,
      shipment: db.shipments.find((s) => s.order_id === o.id) || null,
    }))
    return { data, error: null }
  }
  let q = supabase.from('orders').select('*, items:order_items(*), payment:payments(*), shipment:shipments(*)').order('created_at', { ascending: false })
  if (userId) q = q.eq('user_id', userId)
  if (status) q = q.eq('status', status)
  return q
}

export async function getOrderById(id) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    const o = db.orders.find((x) => x.id === id)
    if (!o) return { data: null, error: { message: 'Pesanan tidak ditemukan.' } }
    const data = {
      ...o,
      items: db.order_items.filter((i) => i.order_id === id),
      payment: db.payments.find((p) => p.order_id === id) || null,
      shipment: db.shipments.find((s) => s.order_id === id) || null,
      history: db.order_status_history.filter((h) => h.order_id === id).sort((a, b) => new Date(a.created_at) - new Date(b.created_at)),
    }
    return { data, error: null }
  }
  const res = await supabase
    .from('orders')
    .select('*, items:order_items(*), payment:payments(*), shipment:shipments(*), history:order_status_history(*)')
    .eq('id', id)
    .maybeSingle()

  if (res.data?.history) {
    res.data.history = [...res.data.history].sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
  }
  return res
}

export async function validateVoucher(code, subtotal) {
  const cleanCode = String(code || '').trim().toUpperCase()
  if (!cleanCode) return { data: { valid: false, error: 'Kode voucher wajib diisi.' }, error: null }

  if (!isSupabaseConfigured) {
    const db = loadDb()
    const now = Date.now()
    const promo = (db.promotions || []).find(
      (p) =>
        String(p.code || '').toUpperCase() === cleanCode &&
        p.is_active !== false &&
        (!p.starts_at || new Date(p.starts_at).getTime() <= now) &&
        (!p.ends_at || new Date(p.ends_at).getTime() >= now)
    )
    if (!promo) return { data: { valid: false, error: 'Kode voucher tidak ditemukan atau sudah tidak berlaku.' }, error: null }
    if (promo.min_purchase && Number(subtotal) < Number(promo.min_purchase)) {
      return { data: { valid: false, error: `Minimal belanja Rp ${Number(promo.min_purchase).toLocaleString('id-ID')}.` }, error: null }
    }
    if (promo.max_uses && Number(promo.used_count || 0) >= Number(promo.max_uses)) {
      return { data: { valid: false, error: 'Kuota voucher sudah habis.' }, error: null }
    }
    let discount = 0
    if (promo.type === 'percentage' && promo.discount_percent) discount = Math.round(Number(subtotal) * (Number(promo.discount_percent) / 100))
    else if (promo.type === 'fixed' && promo.discount_amount) discount = Number(promo.discount_amount)
    discount = Math.min(discount, Number(subtotal))
    return { data: { valid: true, code: promo.code, name: promo.name, type: promo.type, discount_amount: discount }, error: null }
  }

  return supabase.rpc('validate_voucher_preview', { p_code: cleanCode, p_subtotal: Number(subtotal || 0) })
}

export async function createOrder({ user_id, items, shipping, voucher, notes, clearCart = true }) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    const subtotal = items.reduce((s, i) => s + Number(i.price) * Number(i.quantity), 0)
    let discount = 0
    let appliedCode = null
    if (voucher?.code) {
      const check = await validateVoucher(voucher.code, subtotal)
      if (!check.data?.valid) return { data: null, error: { message: check.data?.error || 'Voucher tidak valid.' } }
      discount = Number(check.data.discount_amount || 0)
      appliedCode = check.data.code
      db.promotions = db.promotions.map((p) => (String(p.code || '').toUpperCase() === appliedCode ? { ...p, used_count: (p.used_count || 0) + 1 } : p))
    }
    const shipping_cost = Math.max(0, Number(shipping?.cost || 0))
    const total = Math.max(0, subtotal - discount + shipping_cost)
    const order = {
      id: uid('ord'),
      order_number: `HB-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}${String(new Date().getDate()).padStart(2, '0')}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      user_id,
      status: 'awaiting_payment',
      payment_status: 'unpaid',
      subtotal,
      shipping_cost,
      discount_amount: discount,
      total,
      voucher_code: appliedCode,
      shipping_method: shipping?.method || 'Pengiriman standar',
      shipping_courier: shipping?.courier || null,
      shipping_address_snapshot: shipping?.address || null,
      notes: notes || '',
      created_at: nowIso(),
      updated_at: nowIso(),
    }
    db.orders.push(order)
    for (const it of items) {
      db.order_items.push({
        id: uid('oi'),
        order_id: order.id,
        product_id: it.product_id,
        variant_id: it.variant_id || null,
        product_name: it.name,
        variant_name: it.variant_name || null,
        sku: it.sku || null,
        unit_price: Number(it.price),
        quantity: Number(it.quantity),
        line_total: Number(it.price) * Number(it.quantity),
        image_url: it.image_url || null,
        created_at: nowIso(),
      })
      const p = db.products.find((x) => x.id === it.product_id)
      if (p) {
        if (it.variant_id) {
          const v = db.product_variants.find((x) => x.id === it.variant_id)
          if (v) v.stock = Math.max(0, Number(v.stock || 0) - Number(it.quantity || 0))
        } else {
          p.stock = Math.max(0, Number(p.stock || 0) - Number(it.quantity || 0))
        }
      }
    }
    db.payments.push({ id: uid('pay'), order_id: order.id, method: 'bank_transfer', amount: total, status: 'unpaid', proof_url: null, created_at: nowIso(), updated_at: nowIso() })
    db.order_status_history.push({ id: uid('osh'), order_id: order.id, from_status: null, to_status: 'awaiting_payment', note: 'Pesanan dibuat.', changed_by: user_id, created_at: nowIso() })
    saveDb(db)
    return { data: order, error: null }
  }

  let res = await supabase.rpc('create_order_checkout', {
    p_items: items,
    p_shipping: shipping,
    p_voucher: voucher,
    p_notes: notes,
    p_clear_cart: clearCart,
  })

  if (res.error && (res.error.code === 'PGRST202' || /p_clear_cart|Could not find the function/i.test(res.error.message || ''))) {
    res = await supabase.rpc('create_order_checkout', {
      p_items: items,
      p_shipping: shipping,
      p_voucher: voucher,
      p_notes: notes,
    })
    if (!res.error && clearCart === false && user_id) {
      await syncCartItemsToServer(user_id, useCartStore.getState().items)
    }
  }

  return res
}

export async function submitPaymentProof(order, file) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const path = `${order.user_id}/${order.id}-${Date.now()}-${safeName}`
  const { path: uploadedPath, error: upErr } = await uploadPrivateFile('payment-proofs', path, file, { allowPdf: true, maxMb: 5 })
  if (upErr) return { data: null, error: upErr }

  if (!isSupabaseConfigured) {
    const db = loadDb()
    const o = db.orders.find((x) => x.id === order.id)
    const p = db.payments.find((x) => x.order_id === order.id)
    if (o) {
      o.status = 'awaiting_verification'
      o.payment_status = 'pending_verification'
      o.updated_at = nowIso()
    }
    if (p) {
      p.proof_url = uploadedPath
      p.status = 'pending_verification'
      p.paid_at = nowIso()
      p.updated_at = nowIso()
      p.proof_name = file.name
    }
    db.order_status_history.push({
      id: `osh_${Date.now()}`,
      order_id: order.id,
      from_status: order.status,
      to_status: 'awaiting_verification',
      note: `Bukti pembayaran diunggah (${file.name}).`,
      changed_by: order.user_id,
      created_at: nowIso(),
    })
    saveDb(db)
    return { data: { ok: true }, error: null }
  }

  return supabase.rpc('submit_payment_proof', { p_order_id: order.id, p_proof_url: uploadedPath })
}

export async function updateOrderStatus(orderId, { status, payment_status, note, changed_by, tracking_number, courier }) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    const o = db.orders.find((x) => x.id === orderId)
    if (!o) return { error: { message: 'Pesanan tidak ditemukan.' } }
    const from = o.status
    if (status) o.status = status
    if (payment_status) o.payment_status = payment_status
    o.updated_at = nowIso()
    const pay = db.payments.find((p) => p.order_id === orderId)
    if (pay) {
      if (payment_status) pay.status = payment_status
      pay.updated_at = nowIso()
      if (payment_status === 'paid') pay.verified_at = nowIso()
    }
    let ship = db.shipments.find((s) => s.order_id === orderId)
    if (tracking_number || courier || status === 'shipped' || status === 'completed') {
      if (!ship) {
        ship = { id: uid('ship'), order_id: orderId, created_at: nowIso() }
        db.shipments.push(ship)
      }
      if (tracking_number) ship.tracking_number = tracking_number
      if (courier) ship.courier = courier
      if (status === 'shipped') {
        ship.shipping_status = 'shipped'
        ship.shipped_at = nowIso()
      }
      if (status === 'completed') {
        ship.shipping_status = 'delivered'
        ship.delivered_at = nowIso()
      }
      ship.updated_at = nowIso()
    }
    db.order_status_history.push({ id: uid('osh'), order_id: orderId, from_status: from, to_status: status || from, note: note || 'Status diperbarui.', changed_by: changed_by || null, created_at: nowIso() })
    saveDb(db)
    return { data: o, error: null }
  }
  return supabase.rpc('admin_update_order_status', {
    p_order_id: orderId,
    p_status: status || null,
    p_payment_status: payment_status || null,
    p_note: note || null,
    p_tracking_number: tracking_number || null,
    p_courier: courier || null,
  })
}

export async function getAdminDashboardStats() {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    return {
      data: {
        total_orders: db.orders.length,
        pending_payments: db.payments.filter((p) => p.status === 'pending_verification').length,
        processing_orders: db.orders.filter((o) => ['confirmed', 'processing'].includes(o.status)).length,
        verified_revenue: db.orders.filter((o) => o.payment_status === 'paid').reduce((s, o) => s + Number(o.total || 0), 0),
        total_products: db.products.length,
        total_categories: db.categories.length,
        total_users: db.profiles.filter((p) => p.role === 'user').length,
      },
      error: null,
    }
  }
  return supabase.rpc('get_admin_dashboard_stats')
}
