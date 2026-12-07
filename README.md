# HBSTORE

E-commerce full-stack khusus produk Apple (React + Vite + Tailwind CSS + Supabase), siap deploy ke Vercel.

## Fitur Utama
- **15 Halaman Pelanggan & Publik:** Landing Page, Katalog Produk + Filter/Sorting, Detail Produk (varian, kondisi, battery health, spesifikasi, wishlist), Promo & Voucher, Pencarian, Tentang Kami, Kontak Kami, FAQ, Login & Register (Username + Password), Keranjang, Checkout, Pesanan Berhasil, Metode Pembayaran (Transfer Bank Manual + Upload Bukti Privat), Pembayaran Berhasil, dan Lacak Pesanan.
- **Dashboard Pelanggan:** Ringkasan akun, profil, ganti password, manajemen alamat pengiriman, wishlist, riwayat & detail pesanan, serta tracking pengiriman.
- **Dashboard Admin (Tanpa Grafik/Chart):** Metric cards & tabel operasional, CRUD Produk (foto utama, galeri multi-foto, varian, stok, harga promo, spesifikasi, SKU), CRUD Kategori, Manajemen Pesanan (proses, kurir, resi), Verifikasi Pembayaran (signed URL bukti transfer), Manajemen Pengguna (status aktif, role, reset password bantuan admin), Manajemen Promo/Voucher, Manajemen Banner, Pesan Masuk, Laporan Penjualan/Produk + Ekspor CSV, dan Pengaturan Toko (rekening bank, kontak, logo, metode & tarif pengiriman).
- **Mode Demo Lokal Otomatis:** Bila `.env.local` belum diisi, aplikasi berjalan dalam mode demo lokal (`localStorage`) untuk preview UI tanpa menyentuh database produksi.

---

## 1. Persyaratan & Instalasi Dependency
Pastikan Node.js 18+ (disarankan Node.js 20+) sudah terpasang:
```bash
npm install
```

## 2. Menjalankan Website Secara Lokal
```bash
npm run dev
```
Untuk build produksi:
```bash
npm run build
```

## 3. Membuat & Menghubungkan Project Supabase
1. Buka [Supabase Dashboard](https://supabase.com/dashboard) dan buat project baru (misalnya `hbstore`).
2. Masuk ke **Project Settings → API** (atau **Connect**):
   - Salin **Project URL** (`https://<project-ref>.supabase.co`).
   - Salin **anon / public key** (JANGAN gunakan `service_role` key di frontend).

## 4. Mengatur Environment Variables
Salin `.env.example` menjadi `.env.local`:
```bash
cp .env.example .env.local
```
Isi `.env.local`:
```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-public-key>
VITE_APP_NAME=HBSTORE
```
> **Penting:** `.env.local` dan `.env*` sudah di-ignore oleh `.gitignore` agar tidak pernah ter-commit ke GitHub.

## 5. Menjalankan Database Migrations
Anda memiliki dua cara (pilih salah satu):
- **Cara Cepat (SQL Editor):** Buka **SQL Editor** di Supabase Dashboard, salin seluruh isi [supabase/schema.sql](supabase/schema.sql), lalu klik **Run**.
- **Cara Bertahap (Migrations):** Jalankan berurutan di SQL Editor atau via Supabase CLI:
  1. `supabase/migrations/0001_schema.sql`
  2. `supabase/migrations/0002_orders_payments.sql`
  3. `supabase/migrations/0003_rls.sql`
  4. `supabase/migrations/0004_functions.sql`
  5. `supabase/migrations/0005_storage.sql`
  6. `supabase/seed/0001_seed.sql`

## 6. Storage Buckets & Kebijakan Akses
Script `0005_storage.sql` (dan `schema.sql`) otomatis membuat 4 bucket:
- `product-images` (**Public Read**, Admin Write/Delete)
- `banners` (**Public Read**, Admin Write/Delete)
- `avatars` (**Private**, Owner Read/Write/Delete)
- `payment-proofs` (**Private**, Owner Upload/Read milik sendiri; Admin Read via Signed URL)

Pastikan keempat bucket muncul di menu **Storage** Supabase Dashboard.

## 7. Deploy Edge Functions (Username + Password Auth & Admin)
HBSTORE menggunakan autentikasi **Username + Password** berbasis server-side identity mapping (`auth_identities`) + rate limiting (`auth_rate_limits`) melalui 3 Edge Functions:
- `auth-register`
- `auth-login`
- `admin-manage-user`

Deploy menggunakan Supabase CLI:
```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase secrets set SUPABASE_URL=https://<project-ref>.supabase.co SUPABASE_ANON_KEY=<anon-key> SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
npx supabase functions deploy auth-register --no-verify-jwt
npx supabase functions deploy auth-login --no-verify-jwt
npx supabase functions deploy admin-manage-user --no-verify-jwt
```
> Catatan: `admin-manage-user` memverifikasi JWT dan role admin secara eksplisit di dalam kode fungsinya.

## 8. Membuat Akun Admin Pertama Secara Aman
Registrasi publik selalu membuat role `user` (tidak ada opsi memilih admin di UI). Untuk menjadikan akun pertama sebagai admin:
1. Daftar akun baru lewat halaman `/register` pada website.
2. Jalankan SQL berikut di **Supabase SQL Editor** (ganti `username_admin_anda`):
   ```sql
   update public.profiles
   set role = 'admin', updated_at = now()
   where username = 'username_admin_anda';
   ```
3. Login ulang menggunakan akun tersebut, maka Anda akan diarahkan ke `/admin`.

## 9. Deploy ke Vercel
1. Push repository ke **GitHub** (pastikan `.env.local` tidak ikut ter-push).
2. Buka [Vercel Dashboard](https://vercel.com), pilih **Add New → Project**, lalu import repository GitHub Anda.
3. Konfigurasi Build:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - File `vercel.json` sudah tersedia untuk menangani routing SPA React Router (`/products`, `/admin`, dll).
4. Tambahkan **Environment Variables** di Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_NAME=HBSTORE`
5. Klik **Deploy**.

## 10. Menguji Website Setelah Online
1. Buka URL produksi Vercel, pastikan landing page & kategori dari Supabase tampil.
2. Uji registrasi username/password baru (`/register`), login (`/login`), dan refresh halaman (session harus tetap aktif).
3. Uji coba akses `/admin` dengan akun `user` biasa (harus ditolak / dialihkan ke `/account`).
4. Login sebagai `admin`, tambahkan produk + upload foto, atur rekening bank & kontak di **Pengaturan Toko**, lalu uji alur checkout → upload bukti transfer → verifikasi admin → input resi → tracking pesanan.

## Struktur Penting
- `src/components/` — Komponen UI reusable, Navbar, Footer, ProductCard
- `src/pages/` — Halaman publik, auth, pelanggan, dan admin
- `src/services/` — Layer akses Supabase (+ fallback mode demo lokal)
- `src/stores/` — Zustand stores (`authStore`, `cartStore`, `settingsStore`)
- `supabase/migrations/` & `supabase/schema.sql` — Skema PostgreSQL, RLS, RPC, Storage
- `supabase/functions/` — Edge Functions (`auth-register`, `auth-login`, `admin-manage-user`)
