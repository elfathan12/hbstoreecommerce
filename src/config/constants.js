export const APP_NAME = 'HBSTORE'
export const APP_TAGLINE = 'Premium Apple Products'
export const CURRENCY = 'IDR'

export const ORDER_STATUS = {
  awaiting_payment: { label: 'Menunggu Pembayaran', tone: 'warning' },
  awaiting_verification: { label: 'Menunggu Verifikasi', tone: 'warning' },
  confirmed: { label: 'Pembayaran Dikonfirmasi', tone: 'success' },
  processing: { label: 'Diproses', tone: 'accent' },
  shipped: { label: 'Dikirim', tone: 'accent' },
  completed: { label: 'Selesai', tone: 'success' },
  cancelled: { label: 'Dibatalkan', tone: 'danger' },
}

export const PAYMENT_STATUS = {
  unpaid: { label: 'Belum Dibayar', tone: 'warning' },
  pending_verification: { label: 'Menunggu Verifikasi', tone: 'warning' },
  paid: { label: 'Dibayar', tone: 'success' },
  rejected: { label: 'Ditolak', tone: 'danger' },
  cancelled: { label: 'Dibatalkan', tone: 'muted' },
}

export const DEFAULT_STORE_SETTINGS = {
  store_name: 'HBSTORE',
  store_tagline: 'Apple Baru & Second Terpercaya di Medan',
  store_description: 'HBSTORE adalah toko produk Apple baru dan second berkualitas di Medan. Fokus pada produk asli, unit second lulus uji kualitas, informasi kondisi transparan, dan pelayanan responsif.',
  whatsapp: '0821-8806-1152',
  email: 'rafifalfathan12@gmail.com',
  address: 'Jl. Kenanga Sari, Medan Selayang, Medan',
  bank_name: '',
  bank_account_number: '',
  bank_account_name: '',
  payment_instructions: 'Silakan transfer sesuai total pesanan lalu unggah bukti pembayaran melalui halaman pesanan Anda.',
  shipping_info: 'Melayani pembelian area Medan dan pengiriman ke seluruh Indonesia.',
  footer_text: 'HBSTORE - Toko produk Apple baru & second terpercaya di Medan.',
  instagram_url: 'https://www.instagram.com/hbstore.apple/',
  tiktok_url: '',
}
