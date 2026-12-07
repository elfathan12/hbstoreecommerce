# System Architecture HBSTORE

## Tujuan
Website e-commerce full-stack HBSTORE (khusus produk Apple) yang berfungsi end-to-end: katalog dinamis, auth username/password, cart/checkout, pembayaran transfer manual dengan verifikasi admin, dashboard user/admin, dikelola via Supabase, siap deploy ke Vercel.

## Stack
- **Frontend**: React + Vite + JavaScript (ES6+), Tailwind CSS, React Router DOM, React Hook Form, Zod, Zustand (state UI/cart ringan) + TanStack Query opsional untuk server state (diputuskan saat Phase 3; default: fetch via service layer + Zustand/context seperlunya).
- **Backend/BaaS**: Supabase (PostgreSQL, Auth, Storage, Edge Functions, RLS).
- **Deploy**: GitHub + Vercel (frontend), Supabase hosted (DB/Auth/Storage/Functions).

## Arsitektur Tingkat Tinggi
```
[Browser SPA (React/Vite)]
   |-- public assets (logo/banner/svg lokal)
   |-- route guards (public/user/admin)
   |-- UI components/pages
   |-- services (supabase client + domain services)
   |
   +--> [Supabase Auth] (session/JWT)
   +--> [Postgres + RLS] (data)
   +--> [Storage] (product-images public, banners public, avatars scoped, payment-proofs private)
   +--> [Edge Functions] (operasi sensitif/server-trusted)
            - auth username->internal identity (register/login helper)
            - create order / validate stock / price snapshot
            - validate voucher / compute totals
            - admin bootstrap / guarded admin actions (jika perlu)
            - payment verification workflow hooks
```

## Prinsip Keamanan
- `anon` key hanya di frontend; **service_role key hanya di Edge Functions/server env**.
- RLS aktif di semua tabel privat; policy berbasis `auth.uid()` dan role di `profiles`.
- Harga/total/diskon/stok **divalidasi ulang di backend** (RPC/Edge Function + SQL transaction).
- Username-only auth: mapping username dikelola server-side (tabel private/non-public) + Auth user dibuat dengan identitas internal; tidak ada kredensial plaintext; rate limiting/login attempt protection.
- Bukti bayar di bucket privat, akses via signed URL.

## Modul Aplikasi
- `public/`: landing, catalog, product detail, promo, search, about, contact.
- `auth/`: login, register.
- `user/`: dashboard, profile, password, addresses, wishlist, orders, order detail/tracking.
- `admin/`: dashboard, products, categories, orders, payments, users, promos, reports (tabel), store settings, banners.
- `shared/`: UI kit, layout, guards, formatters, validators, constants.

## Struktur Folder (rencana)
```
hbstore/
  public/
    assets/branding/ banners/ categories/ illustrations/
  src/
    assets/
    components/ (ui, layout, product, cart, common)
    pages/ (public, auth, user, admin)
    layouts/
    hooks/
    services/ (supabase, auth, products, orders, payments, storage, settings)
    stores/
    utils/
    schemas/
    config/
    routes/
  supabase/
    migrations/
    seed/
    functions/
  docs/ (atau file MD di root)
  .env.example
```

## Alur Data Kritis
### 1) Auth Username/Password
- Register: Edge Function validasi username unik + password policy -> buat user Supabase Auth (internal email/identity) -> buat row `profiles` role `user`.
- Login: Edge Function resolve username -> autentikasi aman -> kembalikan session.
- Frontend hanya menyimpan session Supabase; tidak menyimpan password.

### 2) Katalog Produk
- Admin CRUD produk/varian/gambar via UI -> Supabase DB/Storage (RLS admin).
- Publik membaca produk `is_active=true` (policy publik read-only).

### 3) Cart & Checkout
- Cart disimpan per user (DB) / sinkron; validasi stok saat update checkout.
- Checkout memanggil RPC/Edge Function `create_order`:
  - lock/cek stok, hitung ulang harga/promo/voucher/ongkir dari config,
  - buat order + order_items snapshot + shipment + payment pending,
  - kurangi stok atomik, catat status history.

### 4) Pembayaran Manual
- User upload bukti ke bucket privat + simpan record payment.
- Admin verifikasi (accept/reject + alasan) -> update payment/order status via server-side function/RPC dengan audit trail.

### 5) Order Tracking
- Status hanya berubah lewat aksi tervalidasi (admin/system function); history dicatat di `order_status_history`.

## Konvensi
- JavaScript only (no TS) kecuali alasan kuat.
- Tidak ada secret di repo; `.env.example` saja.
- Tidak ada grafik admin.
- Semua angka dashboard/admin dari query DB nyata.
- Money pakai `numeric(12,2)`.

## Keputusan Terbuka (perlu konfirmasi saat implementasi)
- Ongkir: tabel `shipping_methods`/setting tarif flat berbasis zona (admin-configurable) agar tidak mengarang.
- Username-only login: implementasi final via Edge Functions + Supabase Auth; detail mekanisme recovery manual admin akan didokumentasikan.
- Laporan admin: tabel/rekap sederhana (tanpa chart). 