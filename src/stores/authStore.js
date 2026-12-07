import { create } from 'zustand'
import { supabase, isSupabaseConfigured } from '../config/supabase'
import { useCartStore } from './cartStore'
import { clearBuyNowItem } from '../utils/directCheckout'

const DEMO_ADMIN = { id: 'demo-admin', username: 'admin', full_name: 'Admin HBSTORE', role: 'admin', is_active: true }
const DEMO_USER = { id: 'demo-user', username: 'pelanggan', full_name: 'Pelanggan Demo', role: 'user', is_active: true }

let authSubscription = null

export const useAuthStore = create((set, get) => ({
  user: null,
  profile: null,
  accessToken: null,
  loading: true,
  isDemoMode: !isSupabaseConfigured,

  init: async () => {
    if (!isSupabaseConfigured) {
      const saved = localStorage.getItem('hbstore_demo_auth')
      if (saved) {
        try {
          const p = JSON.parse(saved)
          set({ user: { id: p.id }, profile: p, loading: false })
          return
        } catch {}
      }
      set({ loading: false })
      return
    }

    const { data } = await supabase.auth.getSession()
    const session = data?.session
    if (session?.user) {
      set({ accessToken: session.access_token || null })
      await get().loadProfile(session.user)
    } else {
      set({ user: null, profile: null, accessToken: null, loading: false })
    }

    if (!authSubscription) {
      const { data: sub } = supabase.auth.onAuthStateChange(async (event, sess) => {
        if (event === 'INITIAL_SESSION') return
        if (event === 'TOKEN_REFRESHED') {
          set({ accessToken: sess?.access_token || null })
          return
        }
        if (sess?.user) {
          set({ accessToken: sess.access_token || null })
          await get().loadProfile(sess.user)
        } else {
          useCartStore.getState().resetOnLogout()
          clearBuyNowItem()
          set({ user: null, profile: null, accessToken: null, loading: false })
        }
      })
      authSubscription = sub?.subscription || null
    }
  },

  loadProfile: async (user) => {
    if (!isSupabaseConfigured) {
      set({ user, loading: false })
      return
    }
    const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle()
    if (data && data.is_active === false) {
      await supabase.auth.signOut()
      useCartStore.getState().resetOnLogout()
      clearBuyNowItem()
      set({ user: null, profile: null, loading: false })
      return
    }
    const profile = data || {
      id: user.id,
      username: user.user_metadata?.username,
      role: 'user',
      full_name: user.user_metadata?.full_name || '',
      is_active: true,
    }
    set({ user, profile, loading: false })
    await useCartStore.getState().hydrateFromServer(user.id)
  },

  loginDemo: async (username, password) => {
    if (username === 'admin' && password === 'admin123') {
      localStorage.setItem('hbstore_demo_auth', JSON.stringify(DEMO_ADMIN))
      set({ user: { id: DEMO_ADMIN.id }, profile: DEMO_ADMIN })
      return { ok: true, profile: DEMO_ADMIN }
    }
    if (username === 'pelanggan' && password === 'pelanggan123') {
      localStorage.setItem('hbstore_demo_auth', JSON.stringify(DEMO_USER))
      set({ user: { id: DEMO_USER.id }, profile: DEMO_USER })
      return { ok: true, profile: DEMO_USER }
    }
    return { ok: false, error: 'Username atau password salah. (Mode demo: admin/admin123 atau pelanggan/pelanggan123)' }
  },

  login: async (username, password) => {
    if (!isSupabaseConfigured) return get().loginDemo(username, password)
    const { data, error } = await supabase.functions.invoke('auth-login', { body: { username, password } })
    if (error || !data?.session) {
      let msg = data?.error
      if (!msg && error?.context) {
        try {
          const body = await error.context.json()
          msg = body?.error
        } catch {}
      }
      return { ok: false, error: msg || error?.message || 'Login gagal.' }
    }
    const { data: sessionData, error: sessionErr } = await supabase.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    })
    if (sessionErr) {
      return { ok: false, error: sessionErr.message || 'Gagal menyimpan sesi login.' }
    }
    const activeSession = sessionData?.session || data.session
    set({ accessToken: activeSession?.access_token || null })
    await get().loadProfile(sessionData?.user || data.user || activeSession.user)
    return { ok: true, profile: get().profile }
  },

  register: async ({ username, password, full_name }) => {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Registrasi membutuhkan Supabase yang sudah dikonfigurasi (.env.local).' }
    }
    const { data, error } = await supabase.functions.invoke('auth-register', { body: { username, password, full_name } })
    if (error || data?.error) {
      let msg = data?.error
      if (!msg && error?.context) {
        try {
          const body = await error.context.json()
          msg = body?.error
        } catch {}
      }
      return { ok: false, error: msg || error?.message || 'Registrasi gagal.' }
    }
    return get().login(username, password)
  },

  logout: async () => {
    localStorage.removeItem('hbstore_demo_auth')
    useCartStore.getState().resetOnLogout()
    clearBuyNowItem()
    if (isSupabaseConfigured) await supabase.auth.signOut()
    set({ user: null, profile: null, accessToken: null })
  },

  isAdmin: () => get().profile?.role === 'admin',
  isLoggedIn: () => Boolean(get().profile),
}))
