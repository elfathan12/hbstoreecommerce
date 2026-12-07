import { create } from 'zustand'
import { supabase, isSupabaseConfigured } from '../config/supabase'
import { DEFAULT_STORE_SETTINGS } from '../config/constants'

function mergeSettings(data) {
  const merged = { ...DEFAULT_STORE_SETTINGS }
  if (data && typeof data === 'object') {
    for (const [key, value] of Object.entries(data)) {
      if (value !== null && value !== undefined && value !== '') merged[key] = value
    }
  }
  return merged
}

export const useSettingsStore = create((set) => ({
  settings: DEFAULT_STORE_SETTINGS,
  loaded: false,
  load: async () => {
    if (!isSupabaseConfigured) { set({ loaded: true }); return }
    const { data } = await supabase.from('store_settings').select('*').limit(1).maybeSingle()
    if (data) set({ settings: mergeSettings(data), loaded: true })
    else set({ loaded: true })
  },
  save: async (patch) => {
    set((s) => ({ settings: { ...s.settings, ...patch } }))
    if (!isSupabaseConfigured) return { ok: true, local: true }
    const { data: existing } = await supabase.from('store_settings').select('id').limit(1).maybeSingle()
    let result
    if (existing?.id) result = await supabase.from('store_settings').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', existing.id).select().single()
    else result = await supabase.from('store_settings').insert({ ...DEFAULT_STORE_SETTINGS, ...patch }).select().single()
    if (result.error) return { ok: false, error: result.error.message }
    set({ settings: mergeSettings(result.data) })
    return { ok: true }
  },
}))
