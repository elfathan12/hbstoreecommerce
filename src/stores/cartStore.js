import { create } from 'zustand'
import { fetchUserCartItems, syncCartItemsToServer } from '../services/cartService'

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

export const useCartStore = create((set, get) => ({
  items: load('hbstore_cart', []),
  userId: null,

  setUserId: (userId) => set({ userId }),

  hydrateFromServer: async (userId) => {
    set({ userId })
    if (!userId) return
    const localItems = get().items
    const serverItems = await fetchUserCartItems(userId)

    // Merge guest cart items into server cart if user added items before logging in
    if (localItems.length > 0) {
      const merged = [...serverItems]
      for (const loc of localItems) {
        const key = `${loc.product_id}__${loc.variant_id || 'base'}`
        const idx = merged.findIndex((s) => `${s.product_id}__${s.variant_id || 'base'}` === key)
        if (idx >= 0) {
          merged[idx] = { ...merged[idx], quantity: Math.min((merged[idx].quantity || 0) + (loc.quantity || 1), merged[idx].stock || 999) }
        } else {
          merged.push(loc)
        }
      }
      save('hbstore_cart', merged)
      set({ items: merged })
      await syncCartItemsToServer(userId, merged)
    } else if (serverItems.length > 0) {
      save('hbstore_cart', serverItems)
      set({ items: serverItems })
    }
  },

  _persist: (items) => {
    save('hbstore_cart', items)
    set({ items })
    const uid = get().userId
    if (uid) syncCartItemsToServer(uid, items)
  },

  addItem: (item) => {
    const items = [...get().items]
    const key = `${item.product_id}__${item.variant_id || 'base'}`
    const idx = items.findIndex((i) => `${i.product_id}__${i.variant_id || 'base'}` === key)
    if (idx >= 0) {
      const nextQty = Math.min((items[idx].quantity || 0) + (item.quantity || 1), item.stock || 999)
      items[idx] = { ...items[idx], quantity: nextQty }
    } else {
      items.push({ ...item, quantity: Math.min(item.quantity || 1, item.stock || 999), selected: true })
    }
    get()._persist(items)
  },

  updateQty: (key, quantity) => {
    const items = get().items.map((i) => {
      const k = `${i.product_id}__${i.variant_id || 'base'}`
      if (k !== key) return i
      return { ...i, quantity: Math.max(1, Math.min(quantity, i.stock || 999)) }
    })
    get()._persist(items)
  },

  toggleSelect: (key) => {
    const items = get().items.map((i) => {
      const k = `${i.product_id}__${i.variant_id || 'base'}`
      return k === key ? { ...i, selected: !i.selected } : i
    })
    get()._persist(items)
  },

  selectAll: (selected) => {
    const items = get().items.map((i) => ({ ...i, selected }))
    get()._persist(items)
  },

  removeItem: (key) => {
    const items = get().items.filter((i) => `${i.product_id}__${i.variant_id || 'base'}` !== key)
    get()._persist(items)
  },

  clearSelected: () => {
    const items = get().items.filter((i) => !i.selected)
    get()._persist(items)
  },

  clear: () => get()._persist([]),

  count: () => get().items.reduce((s, i) => s + Number(i.quantity || 0), 0),
  selectedItems: () => get().items.filter((i) => i.selected),
  subtotal: () => get().items.filter((i) => i.selected).reduce((s, i) => s + Number(i.price || 0) * Number(i.quantity || 0), 0),
}))
