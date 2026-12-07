# AGENTS.md — Panduan Kerja untuk Agent di Repo HBSTORE

## Konteks Proyek
HBSTORE adalah e-commerce full-stack khusus produk Apple. Target: production-ready, bukan prototype statis.

## Aturan Wajib
- Jangan ubah HBSTORE menjadi marketplace umum; semua konten terkait ekosistem Apple.
- Jangan pakai logo Apple sebagai logo utama; jangan klaim authorized reseller.
- Jangan minta user menyediakan logo/banner dulu; aset visual harus dibuat.
- Jangan pakai grafik/chart/diagram di dashboard admin.
- Jangan buat fitur palsu/tombol mati/data bisnis palsu.
- Semua produk dikelola via Admin Dashboard (tanpa edit kode).
- Gunakan JavaScript (bukan TypeScript) kecuali ada alasan kuat dan didokumentasikan.
- Jangan commit/push/deploy dengan secret; jangan minta API key/password di chat.

## Stack & Struktur
- Frontend: React + Vite + Tailwind + React Router + React Hook Form + Zod + Zustand/Context.
- Backend: Supabase (Postgres, Auth, Storage, Edge Functions, RLS).
- Simpan aset di `public/assets/{branding,banners,categories,illustrations}`.
- Simpan SQL di `supabase/migrations` dan `supabase/seed`.
- Simpan Edge Functions di `supabase/functions`.

## Keamanan & Data
- RLS wajib untuk tabel privat.
- `service_role` hanya di server/Edge Function env, never di frontend.
- Harga/total/stok/voucher divalidasi ulang di backend (RPC/transaction).
- Gunakan `numeric` untuk uang; snapshot data di `order_items`.
- Bukti pembayaran di bucket privat (signed URL).

## Auth (Username + Password)
- Register/login pakai username + password.
- Jangan simpan password plaintext/manual hashing custom jika Supabase Auth bisa dipakai.
- Implementasi harus aman (server-side identity mapping), dengan rate limiting.
- Jangan expose mapping username publik.

## UX/UI
- Premium, minimalis, bersih, responsif (360–1920).
- Tidak ada rating palsu. Empty state elegan saat data kosong.
- Label "DEMO" jelas jika ada data demo; jangan campur dengan transaksi nyata.

## Workflow
- Kerjakan per phase (lihat `ROADMAP.md`), jangan loncat ke semua fitur sekaligus.
- Setelah tiap phase: laporkan apa yang selesai, file berubah, cara verifikasi, dan aksi user berikutnya.
- Jangan hapus mockup/aset asli. Jangan timpa file penting tanpa alasan.
- Sebelum klaim selesai: uji alur terkait; jalankan lint/build/test yang tersedia.

## Perintah yang Umum (setelah project di-init)
- Install: `npm install`
- Dev: `npm run dev`
- Build: `npm run build`
- Lint: `npm run lint` (jika ada)

## Saat Butuh Tindakan User
Jelaskan singkat: apa, kenapa, di mana, langkah, cara cek berhasil. Jangan minta secret di chat.