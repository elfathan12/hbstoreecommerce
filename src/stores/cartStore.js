import { create } from 'zustand'
import { isSupabaseConfigured } from '../config/supabase'
import {
  clearServerCart,
  deleteSelectedServerCartItems,
  deleteServerCartItem,
  fetchUserCartItems,
  getCartItemKey,
  syncCartItemsToServer,
  updateAllServerCartSelection,
  upsertServerCartItem,
} from '../services/cartService'

const GUEST_CART_KEY = 'hbstore_guest_cart'
const LEGACY_CART_KEY = 'hbstore_cart'
const getUserCartKey = (uid) => `hbstore_user_cart_${uid}`

function load(key, fallback) {
  try {
    const v = localStorage.getItem(key)
    return v ? JSON.parse(v) : fallback
  } catch {
    return fallback
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key)
  } catch {}
}

// Migrasikan cache demo mode sekali, lalu hapus key lama agar tidak ikut ter-merge ke akun Supabase.
if (typeof localStorage !== 'undefined') {
  if (!isSupabaseConfigured && !localStorage.getItem(GUEST_CART_KEY) && localStorage.getItem(LEGACY_CART_KEY)) {
    const legacy = load(LEGACY_CART_KEY, [])
    if (Array.isArray(legacy) && legacy.length > 0) save(GUEST_CART_KEY, legacy)
  }
  removeStorage(LEGACY_CART_KEY)
}

function mergeItems(baseItems = [], extraItems = []) {
  const merged = [...baseItems]
  for (const extra of extraItems) {
    if (!extra?.product_id) continue
    const key = getCartItemKey(extra)
    const idx = merged.findIndex((s) => getCartItemKey(s) === key)
    if (idx >= 0) {
      merged[idx] = {
        ...merged[idx],
        quantity: Math.min((Number(merged[idx].quantity) || 0) + (Number(extra.quantity) || 1), Number(merged[idx].stock) || 999),
      }
    } else {
      merged.push(extra)
    }
  }
  return merged
}

export const useToastStore = create((set) => {
  // Toast diberi state `leaving` sesaat sebelum dihapus agar animasi keluar dapat diputar.
  const EXIT_MS = 260
  const dismiss = (id) => {
    set((s) => ({ toasts: s.toasts.map((t) => (t.id === id ? { ...t, leaving: true } : t)) }))
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), EXIT_MS)
  }
  return {
    toasts: [],
    push: (toast) => {
      const id = Date.now() + Math.random()
      const item = { id, tone: 'info', duration: 3200, ...toast, leaving: false }
      set((s) => ({ toasts: [...s.toasts, item] }))
      setTimeout(() => dismiss(id), Math.max(0, item.duration - EXIT_MS))
    },
    remove: (id) => dismiss(id),
  }
})

let syncChain = Promise.resolve()
let activeHydration = null

function enqueueServerOp(uid, op, onError) {
  if (!isSupabaseConfigured || !uid) return Promise.resolve({ error: null })
  syncChain = syncChain
    .catch(() => undefined)
    .then(async () => {
      if (useCartStore.getState().userId !== uid) return { error: null }
      const res = await op()
      if (res?.error) onError?.(uid, res.error)
      return res
    })
  return syncChain
}

export const useCartStore = create((set, get) => ({
  items: load(GUEST_CART_KEY, []),
  userId: null,
  hydratedUserId: null,
  hydrating: false,
  mutationRev: 0,

  _saveLocal: (uid, items) => {
    removeStorage(LEGACY_CART_KEY)
    save(uid && isSupabaseConfigured ? getUserCartKey(uid) : GUEST_CART_KEY, items)
  },

  _handleServerError: async (uid, error) => {
    console.error('[cartStore] Cart sync failed:', error)
    useToastStore.getState().push({
      tone: 'error',
      message: 'Gagal menyinkronkan keranjang ke server. Memuat ulang keranjang...',
    })
    if (get().userId !== uid) return
    const { data: fresh, error: fetchErr } = await fetchUserCartItems(uid)
    if (!fetchErr && Array.isArray(fresh) && get().userId === uid) {
      get()._saveLocal(uid, fresh)
      set({ items: fresh })
    }
  },

  setUserId: (userId) => set({ userId }),

  resetOnLogout: () => {
    removeStorage(LEGACY_CART_KEY)
    const guestItems = load(GUEST_CART_KEY, [])
    set({
      userId: null,
      hydratedUserId: null,
      hydrating: false,
      mutationRev: get().mutationRev + 1,
      items: Array.isArray(guestItems) ? guestItems : [],
    })
  },

  hydrateFromServer: async (userId, { force = false } = {}) => {
    if (!userId) {
      get().resetOnLogout()
      return
    }
    removeStorage(LEGACY_CART_KEY)

    if (!isSupabaseConfigured) {
      set({ userId, hydratedUserId: userId, hydrating: false })
      return
    }

    if (!force && get().hydratedUserId === userId && get().userId === userId) {
      return
    }

    if (activeHydration?.userId === userId && !force) {
      return activeHydration.promise
    }

    const promise = (async () => {
      // Ambil & kosongkan keranjang guest sebelum async fetch agar tidak pernah ter-merge berulang.
      const guestItems = load(GUEST_CART_KEY, [])
      if (guestItems.length > 0) removeStorage(GUEST_CART_KEY)

      if (get().userId !== userId && guestItems.length === 0) {
        const cached = load(getUserCartKey(userId), [])
        set({ userId, items: Array.isArray(cached) ? cached : [], hydrating: true })
      } else {
        set({ userId, hydrating: true })
      }

      await syncChain.catch(() => undefined)
      if (get().userId !== userId) return

      const startRev = get().mutationRev
      const { data: serverItems, error } = await fetchUserCartItems(userId)
      if (get().userId !== userId) return

      if (error || !Array.isArray(serverItems)) {
        console.error('[cartStore] Failed to hydrate cart:', error)
        if (guestItems.length > 0) {
          const fallback = mergeItems(get().items, guestItems)
          get()._saveLocal(userId, fallback)
          set({ items: fallback, hydrating: false, hydratedUserId: userId })
        } else {
          set({ hydrating: false, hydratedUserId: userId })
        }
        return
      }

      if (get().mutationRev !== startRev) {
        const current = guestItems.length > 0 ? mergeItems(get().items, guestItems) : get().items
        get()._saveLocal(userId, current)
        set({ items: current, hydrating: false, hydratedUserId: userId })
        enqueueServerOp(userId, () => syncCartItemsToServer(userId, current), get()._handleServerError)
        return
      }

      if (guestItems.length > 0) {
        const merged = mergeItems(serverItems, guestItems)
        get()._saveLocal(userId, merged)
        set({ items: merged, hydrating: false, hydratedUserId: userId })
        enqueueServerOp(userId, () => syncCartItemsToServer(userId, merged), get()._handleServerError)
        return
      }

      // Selalu sinkronkan hasil server termasuk saat server kosong agar item yang sudah dihapus tidak tersisa.
      get()._saveLocal(userId, serverItems)
      set({ items: serverItems, hydrating: false, hydratedUserId: userId })
    })()

    activeHydration = { userId, promise }
    try {
      await promise
    } finally {
      if (activeHydration?.promise === promise) activeHydration = null
    }
  },

  addItem: (item) => {
    const uid = get().userId
    const items = [...get().items]
    const key = getCartItemKey(item)
    const idx = items.findIndex((i) => getCartItemKey(i) === key)
    let savedItem
    if (idx >= 0) {
      const nextQty = Math.min((Number(items[idx].quantity) || 0) + (Number(item.quantity) || 1), Number(item.stock) || 999)
      savedItem = { ...items[idx], quantity: nextQty }
      items[idx] = savedItem
    } else {
      savedItem = { ...item, quantity: Math.min(Number(item.quantity) || 1, Number(item.stock) || 999), selected: true }
      items.push(savedItem)
    }
    get()._saveLocal(uid, items)
    set({ items, mutationRev: get().mutationRev + 1 })
    enqueueServerOp(uid, () => upsertServerCartItem(uid, savedItem), get()._handleServerError)
  },

  updateQty: (key, quantity) => {
    const uid = get().userId
    let updatedItem = null
    const items = get().items.map((i) => {
      if (getCartItemKey(i) !== key) return i
      updatedItem = { ...i, quantity: Math.max(1, Math.min(quantity, Number(i.stock) || 999)) }
      return updatedItem
    })
    get()._saveLocal(uid, items)
    set({ items, mutationRev: get().mutationRev + 1 })
    if (updatedItem) {
      enqueueServerOp(uid, () => upsertServerCartItem(uid, updatedItem), get()._handleServerError)
    }
  },

  toggleSelect: (key) => {
    const uid = get().userId
    let updatedItem = null
    const items = get().items.map((i) => {
      if (getCartItemKey(i) !== key) return i
      updatedItem = { ...i, selected: !i.selected }
      return updatedItem
    })
    get()._saveLocal(uid, items)
    set({ items, mutationRev: get().mutationRev + 1 })
    if (updatedItem) {
      enqueueServerOp(uid, () => upsertServerCartItem(uid, updatedItem), get()._handleServerError)
    }
  },

  selectAll: (selected) => {
    const uid = get().userId
    const items = get().items.map((i) => ({ ...i, selected }))
    get()._saveLocal(uid, items)
    set({ items, mutationRev: get().mutationRev + 1 })
    enqueueServerOp(uid, () => updateAllServerCartSelection(uid, selected), get()._handleServerError)
  },

  removeItem: (key) => {
    const uid = get().userId
    const target = get().items.find((i) => getCartItemKey(i) === key)
    const items = get().items.filter((i) => getCartItemKey(i) !== key)
    get()._saveLocal(uid, items)
    set({ items, mutationRev: get().mutationRev + 1 })
    if (target) {
      enqueueServerOp(uid, () => deleteServerCartItem(uid, target), get()._handleServerError)
    }
  },

  clearSelected: () => {
    const uid = get().userId
    const current = get().items
    const removedItems = current.filter((i) => i.selected)
    const remainingItems = current.filter((i) => !i.selected)
    get()._saveLocal(uid, remainingItems)
    set({ items: remainingItems, mutationRev: get().mutationRev + 1 })
    if (removedItems.length > 0) {
      enqueueServerOp(
        uid,
        () => deleteSelectedServerCartItems(uid, removedItems, remainingItems),
        get()._handleServerError,
      )
    }
  },

  clear: () => {
    const uid = get().userId
    get()._saveLocal(uid, [])
    set({ items: [], mutationRev: get().mutationRev + 1 })
    enqueueServerOp(uid, () => clearServerCart(uid), get()._handleServerError)
  },

  count: () => get().items.reduce((s, i) => s + Number(i.quantity || 0), 0),
  selectedItems: () => get().items.filter((i) => i.selected),
  subtotal: () => get().items.filter((i) => i.selected).reduce((s, i) => s + Number(i.price || 0) * Number(i.quantity || 0), 0),
}))
