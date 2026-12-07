import { supabase, isSupabaseConfigured } from '../config/supabase'

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const PROOF_TYPES = [...IMAGE_TYPES, 'application/pdf']

export function validateUploadFile(file, { allowPdf = false, maxMb = 5 } = {}) {
  if (!file) return { ok: false, error: 'File belum dipilih.' }
  const allowed = allowPdf ? PROOF_TYPES : IMAGE_TYPES
  if (!allowed.includes(file.type)) {
    return { ok: false, error: allowPdf ? 'Format file harus JPG, PNG, WebP, atau PDF.' : 'Format gambar harus JPG, PNG, atau WebP.' }
  }
  if (file.size > maxMb * 1024 * 1024) {
    return { ok: false, error: `Ukuran file maksimal ${maxMb}MB.` }
  }
  return { ok: true }
}

function safeName(name = 'file') {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_')
}

export async function uploadPublicFile(bucket, folder, file) {
  const check = validateUploadFile(file, { allowPdf: false, maxMb: 5 })
  if (!check.ok) return { url: null, path: null, error: { message: check.error } }

  if (!isSupabaseConfigured) {
    return {
      url: null,
      path: null,
      error: { message: 'Upload file ke Storage membutuhkan koneksi Supabase (.env.local). Di mode lokal gunakan path /assets/... atau URL gambar.' },
    }
  }

  const path = `${folder}/${Date.now()}-${safeName(file.name)}`
  const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: false, contentType: file.type })
  if (error) return { url: null, path: null, error }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return { url: data?.publicUrl || null, path, error: null }
}

export async function uploadPrivateFile(bucket, path, file, { allowPdf = false, maxMb = 5 } = {}) {
  const check = validateUploadFile(file, { allowPdf, maxMb })
  if (!check.ok) return { path: null, error: { message: check.error } }

  if (!isSupabaseConfigured) {
    return { path: `local-demo://${file.name}`, error: null }
  }

  const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true, contentType: file.type })
  if (error) return { path: null, error }
  return { path, error: null }
}

export async function getSignedUrl(bucket, path, expiresIn = 300) {
  if (!path) return { url: null, error: null }
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('/')) {
    return { url: path, error: null }
  }
  if (!isSupabaseConfigured || path.startsWith('local-demo://')) {
    return { url: null, error: null }
  }
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn)
  return { url: data?.signedUrl || null, error }
}

export function extractStoragePath(bucket, publicUrlOrPath) {
  if (!publicUrlOrPath) return null
  const marker = `/storage/v1/object/public/${bucket}/`
  const idx = publicUrlOrPath.indexOf(marker)
  if (idx >= 0) return decodeURIComponent(publicUrlOrPath.slice(idx + marker.length))
  if (!publicUrlOrPath.startsWith('http') && !publicUrlOrPath.startsWith('/') && !publicUrlOrPath.startsWith('local-demo://')) {
    return publicUrlOrPath
  }
  return null
}

export async function removeStorageFile(bucket, publicUrlOrPath) {
  if (!isSupabaseConfigured) return { error: null }
  const path = extractStoragePath(bucket, publicUrlOrPath)
  if (!path) return { error: null }
  return supabase.storage.from(bucket).remove([path])
}
