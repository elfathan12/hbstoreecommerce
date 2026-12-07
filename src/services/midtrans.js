const SNAP_SCRIPT_ID = 'midtrans-snap-script'
const SNAP_SCRIPT_URL = 'https://app.sandbox.midtrans.com/snap/snap.js'

const clientKey = (import.meta.env.VITE_MIDTRANS_CLIENT_KEY || '').trim()

export const isMidtransConfigured = Boolean(clientKey)

let snapPromise = null

export function loadSnapScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Midtrans hanya tersedia di browser.'))
  }
  if (window.snap) return Promise.resolve(window.snap)
  if (!clientKey) {
    return Promise.reject(new Error('VITE_MIDTRANS_CLIENT_KEY belum dikonfigurasi.'))
  }
  if (snapPromise) return snapPromise

  snapPromise = new Promise((resolve, reject) => {
    const finish = () => {
      if (window.snap) resolve(window.snap)
      else reject(new Error('Midtrans Snap gagal dimuat.'))
    }

    const existing = document.getElementById(SNAP_SCRIPT_ID)
    if (existing) {
      existing.addEventListener('load', finish)
      existing.addEventListener('error', () => reject(new Error('Gagal memuat Midtrans Snap.')))
      return
    }

    const script = document.createElement('script')
    script.id = SNAP_SCRIPT_ID
    script.src = SNAP_SCRIPT_URL
    script.async = true
    script.setAttribute('data-client-key', clientKey)
    script.onload = finish
    script.onerror = () => reject(new Error('Gagal memuat Midtrans Snap.'))
    document.head.appendChild(script)
  })

  snapPromise.catch(() => {
    snapPromise = null
  })

  return snapPromise
}
