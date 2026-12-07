import { supabase, isSupabaseConfigured } from '../config/supabase'
import { loadDb, saveDb, nowIso } from './localDb'
import { getSignedUrl } from './storageService'
import { useAuthStore } from '../stores/authStore'

async function resolveAccessToken() {
  if (!isSupabaseConfigured || !supabase) return null
  const remember = (token) => {
    if (token) useAuthStore.setState({ accessToken: token })
    return token || null
  }
  try {
    const { data } = await supabase.auth.getSession()
    let session = data?.session
    const expiresAt = Number(session?.expires_at || 0) * 1000
    const isExpired = !session?.access_token || !expiresAt || expiresAt - Date.now() < 60 * 1000
    if (isExpired) {
      const { data: refreshed, error: refreshErr } = await supabase.auth.refreshSession()
      if (!refreshErr && refreshed?.session?.access_token) {
        session = refreshed.session
      } else {
        // Jangan kirim token kedaluwarsa ke Edge Function (gateway akan menolak dengan Unauthorized).
        session = null
      }
    }
    if (session?.access_token) return remember(session.access_token)
  } catch {}
  // Fallback to token stored during login; hanya jika belum kedaluwarsa.
  const stored = useAuthStore.getState().accessToken
  if (stored) {
    try {
      const payload = JSON.parse(globalThis.atob(stored.split('.')[1] || ''))
      const exp = Number(payload?.exp || 0) * 1000
      if (exp && exp - Date.now() > 30 * 1000) return stored
    } catch {
      // token tidak bisa dibaca; jangan dipakai
    }
  }
  return null
}

function extractErrorMessage(payload, fallback) {
  if (!payload) return fallback
  if (typeof payload === 'string') return payload.trim() || fallback
  let base = fallback
  if (typeof payload.error === 'string') base = payload.error || fallback
  else if (payload.error?.message) base = payload.error.message
  else if (typeof payload.message === 'string') base = payload.message || fallback
  else if (typeof payload.status_message === 'string') base = payload.status_message || fallback
  else if (Array.isArray(payload.error_messages) && payload.error_messages.length) {
    base = payload.error_messages.join(', ')
  } else if (payload.midtrans) {
    const nested = extractErrorMessage(payload.midtrans, '')
    if (nested) base = nested
  }
  // Sertakan reason dari Edge Function agar sumber 401/403 mudah didiagnosa.
  if (payload.reason && typeof payload.reason === 'string' && !base.includes(payload.reason)) {
    return `${base} (${payload.reason})`
  }
  return base
}

export async function listPayments() {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    const data = db.payments
      .map((p) => ({ ...p, order: db.orders.find((o) => o.id === p.order_id) || null }))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    return { data, error: null }
  }
  return supabase.from('payments').select('*, order:orders(*, items:order_items(*))').order('created_at', { ascending: false })
}

export async function getPaymentProofSignedUrl(proofPath) {
  return getSignedUrl('payment-proofs', proofPath, 300)
}

function isJwtLike(token) {
  if (!token || typeof token !== 'string') return false
  if (token.startsWith('sb_publishable_')) return false
  const parts = token.split('.')
  return parts.length === 3 && parts.every((p) => p.length > 0)
}

async function invokeMidtrans(orderId, accessToken, currentUserId) {
  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim()
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()
  // Pakai fetch langsung agar header Authorization pasti terkirim apa adanya.
  // Authorization = JWT sesi user (agar lolos gateway verify_jwt; sb_publishable_ bukan JWT).
  // Identitas user tetap diverifikasi server-side dari body.access_token / x-user-token.
  const res = await fetch(`${supabaseUrl}/functions/v1/midtrans-create-transaction`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      apikey: anonKey || '',
      'x-user-token': accessToken,
    },
    body: JSON.stringify({ order_id: orderId, access_token: accessToken, user_id: currentUserId }),
  })
  const text = await res.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text || null }
  if (!res.ok) {
    return { data, error: { message: extractErrorMessage(data, `HTTP ${res.status}`), context: { status: res.status, json: async () => data, text: async () => text, clone: () => ({ json: async () => data }) } } }
  }
  return { data, error: null }
}

export async function createMidtransTransaction(orderId) {
  if (!isSupabaseConfigured) {
    return { data: null, error: { message: 'Pembayaran online belum tersedia saat ini. Silakan coba beberapa saat lagi.' } }
  }
  const fallback = 'Gagal menyiapkan pembayaran. Silakan coba lagi.'
  try {
    let accessToken = await resolveAccessToken()
    if (!accessToken || !isJwtLike(accessToken)) {
      return { data: null, error: { message: 'Sesi login habis atau tidak valid. Silakan login ulang lalu coba bayar kembali.' } }
    }
    const currentUserId = useAuthStore.getState().profile?.id || useAuthStore.getState().user?.id || null

    let { data, error } = await invokeMidtrans(orderId, accessToken, currentUserId)

    // Satu kali retry jika token ditolak (sesi kadaluarsa / token stale).
    if (error) {
      const status = error?.context?.status
      let bodyMsg = ''
      try {
        if (error?.context && typeof error.context.clone === 'function') {
          const body = await error.context.clone().json()
          bodyMsg = extractErrorMessage(body, '')
        }
      } catch {}
      const unauthorized = status === 401 || /unauthorized|invalid jwt|jwt/i.test(`${bodyMsg} ${error.message || ''}`)
      if (unauthorized) {
        const { data: refreshed } = await supabase.auth.refreshSession()
        const freshToken = refreshed?.session?.access_token
        if (freshToken && isJwtLike(freshToken)) {
          useAuthStore.setState({ accessToken: freshToken })
          accessToken = freshToken
          ;({ data, error } = await invokeMidtrans(orderId, accessToken, currentUserId))
        } else {
          // Sesi benar-benar tidak bisa diperbarui; jangan kirim request kosong/ulang sia-sia.
          return { data: null, error: { message: 'Sesi login habis. Silakan login ulang lalu coba bayar kembali.' } }
        }
      }
    }

    if (error) {
      let message = error.message || fallback
      try {
        const context = error.context
        if (context && typeof context.json === 'function') {
          const body = await context.json()
          message = extractErrorMessage(body, message)
        } else if (context && typeof context.text === 'function') {
          const text = await context.text()
          message = extractErrorMessage(text, message)
        }
      } catch {}
      return { data: null, error: { ...error, message } }
    }
    if (data?.error) {
      return { data: null, error: { message: extractErrorMessage(data, fallback) } }
    }
    return { data, error: null }
  } catch (e) {
    return { data: null, error: { message: e?.message || fallback } }
  }
}

export async function verifyPayment(paymentId, { status, note, adminId }) {
  if (!isSupabaseConfigured) {
    const db = loadDb()
    const p = db.payments.find((x) => x.id === paymentId)
    if (!p) return { error: { message: 'Pembayaran tidak ditemukan.' } }
    p.status = status
    p.verified_at = nowIso()
    p.verified_by = adminId || null
    p.rejection_reason = status === 'rejected' ? (note || 'Bukti pembayaran ditolak.') : null
    p.updated_at = nowIso()
    const o = db.orders.find((x) => x.id === p.order_id)
    if (o) {
      const from = o.status
      if (status === 'paid') {
        o.status = 'confirmed'
        o.payment_status = 'paid'
      }
      if (status === 'rejected') {
        o.status = 'awaiting_payment'
        o.payment_status = 'rejected'
      }
      o.updated_at = nowIso()
      db.order_status_history.push({
        id: `osh_${Date.now()}`,
        order_id: o.id,
        from_status: from,
        to_status: o.status,
        note: note || (status === 'paid' ? 'Pembayaran diverifikasi admin.' : 'Bukti pembayaran ditolak.'),
        changed_by: adminId || null,
        created_at: nowIso(),
      })
    }
    saveDb(db)
    return { data: p, error: null }
  }
  return supabase.rpc('admin_verify_payment', { p_payment_id: paymentId, p_status: status, p_note: note })
}
