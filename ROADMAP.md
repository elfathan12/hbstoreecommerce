# Roadmap HBSTORE

## Phase 1 — Analisis Proyek (SELESAI)
- [x] Periksa isi folder proyek.
- [x] Ekstrak dan inventarisasi mockup (15 PNG).
- [x] Analisis desain, arsitektur, schema, roadmap, agents, brand guidelines.

## Phase 2 — Branding dan Asset (SELESAI)
- [x] Buat logo HBSTORE (SVG) dan favicon di `public/assets/branding/`.
- [x] Finalisasi palet & tipografi di `BRAND_GUIDELINES.md`.
- [x] Siapkan banner hero, promo, kategori, dan foto pendukung di `public/assets/photos/`.

## Phase 3 — UI Foundation (SELESAI)
- [x] Setup Vite + React + Tailwind + React Router + Zustand + React Hook Form + Zod.
- [x] Setup design tokens, layout, reusable components, `.env.example`, dan `src/config/supabase.js`.

## Phase 4 — Frontend Pages (SELESAI)
- [x] Layout publik (Navbar/Footer) + responsive, perbaikan link `/account/wishlist`.
- [x] 15 halaman utama: Landing, Product Listing, Product Detail, Promo, Search, About, Contact (+ FAQ), Login, Register, Cart, Checkout, Order Success, Payment Method, Payment Success, Order Tracking.
- [x] User Dashboard lengkap (Ringkasan, Pesanan, Detail, Profil & Password, Alamat, Wishlist).
- [x] Admin Dashboard lengkap tanpa grafik (Dashboard, Produk, Kategori, Pesanan, Pembayaran, Pengguna, Promo, Laporan + CSV, Banner, Pesan, Pengaturan Toko, Logout).

## Phase 5 — Supabase Backend (SELESAI — siap diterapkan ke project Supabase user)
- [x] Migration schema + index + trigger `updated_at` (`0001_schema.sql`, `0002_orders_payments.sql`).
- [x] RLS policies ketat (`0003_rls.sql`).
- [x] Storage buckets & policies (`0005_storage.sql`).
- [x] SQL functions/RPC (`validate_voucher_preview`, `create_order_checkout`, `submit_payment_proof`, `admin_update_order_status`, `admin_verify_payment`, `get_admin_dashboard_stats`).
- [x] Seed minimal aman (`0001_seed.sql`) & file gabungan `supabase/schema.sql`.

## Phase 6 — Authentication (SELESAI)
- [x] Edge Functions `auth-register`, `auth-login`, dan `admin-manage-user`.
- [x] Rate limiting & proteksi brute force via `auth_rate_limits`.
- [x] Session persistence, logout, route guards (`ProtectedRoute`, `AdminRoute`, `GuestRoute`).

## Phase 7 — User Features (SELESAI)
- [x] Katalog dinamis, filter kategori/kondisi/harga, sorting, pencarian multi-kolom.
- [x] Detail produk + varian + spesifikasi + kondisi/battery health + stok real + wishlist.
- [x] Sinkronisasi cart ke tabel `carts`/`cart_items`, validasi voucher server-side, checkout, upload bukti bayar privat, tracking pesanan.

## Phase 8 — Admin Features (SELESAI)
- [x] Dashboard ringkasan dengan metric cards & tabel operasional (tanpa grafik).
- [x] CRUD produk, galeri `product_images`, varian, kategori, banner (dengan upload Storage).
- [x] Manajemen pesanan, verifikasi pembayaran via Signed URL, manajemen pengguna + reset password bantuan admin, promo/voucher, laporan + CSV, pengaturan toko + metode pengiriman.

## Phase 9 — Integration (SELESAI di kode; menunggu env Supabase user)
- [x] Seluruh halaman terhubung ke service layer Supabase.
- [x] Empty state elegan saat katalog/data kosong (tanpa data bisnis fiktif).

## Phase 10 — Testing & Hardening (SELESAI LOKAL; menunggu uji live Supabase)
- [x] Perbaikan bug query `categorySlug`, constraint `specifications`/`sku`/`category_id`, RLS `submit_payment_proof`, dan validasi `shipping_methods`.
- [x] Verifikasi `npm install`, `npm run build`, `npm run lint`, `npm test` (5/5 unit tests), dan uji browser lokal (desktop & mobile 390px, 0 console/network errors).
- [ ] Pengujian end-to-end dengan project Supabase live (setelah `.env.local` & Edge Functions diisi user).

## Phase 11 — Deployment & Handover (SIAP DEPLOY)
- [x] `vercel.json`, `.env.example`, `.gitignore`, `supabase/schema.sql`, dan `README.md` lengkap.
- [ ] User mengisi `.env.local`, menjalankan `supabase/schema.sql`, deploy Edge Functions, dan deploy ke Vercel.
