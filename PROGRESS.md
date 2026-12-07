# PROGRESS.md — Log Pengembangan HBSTORE

## Status Terakhir
- **Tahap Selesai:** Seluruh pengembangan frontend (15 halaman + User Dashboard + Admin Dashboard), backend Supabase (`schema.sql`, migrations `0001`–`0005`, RLS, RPC, Storage, Edge Functions `auth-register`, `auth-login`, `admin-manage-user`), konfigurasi Vercel & dokumentasi, serta **verifikasi lokal Phase 10** (`npm run build`, `npm run lint`, `npm test` 5/5 lulus, dan uji browser lokal pada desktop & mobile 390px dengan 0 error).
- **Tahap Berikutnya:** Pengujian end-to-end dengan project Supabase live & deployment ke Vercel (memerlukan kredensial Supabase milik user).
- **Pekerjaan Pending (Menunggu Aksi/Kredensial User):**
  1. Mengisi `.env.local` dengan `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`.
  2. Menjalankan `supabase/schema.sql` di Supabase SQL Editor.
  3. Deploy Edge Functions (`auth-register`, `auth-login`, `admin-manage-user`) & set secrets.
  4. Bootstrap admin pertama via SQL (`0006_admin_bootstrap.sql`).
  5. Deploy ke Vercel dengan env variables production.

## Masalah yang Ditemukan Saat Audit & Solusi yang Diterapkan
1. **`node_modules/.bin` rusak akibat `npm install` timeout sebelumnya (`.vite-*`, `.tsc-*`, `.rolldown-*`):**
   - *Solusi:* Membersihkan `node_modules` dan menjalankan ulang `npm install --no-audit --no-fund`.
2. **Celah RLS pada `orders` & `payments` + blokir update status saat upload bukti transfer (`PaymentPage.jsx`):**
   - *Solusi:* Membuat RPC `submit_payment_proof` (`SECURITY DEFINER`) dan menutup akses `INSERT`/`UPDATE` langsung dari client pada `orders`, `order_items`, dan `payments` di `0003_rls.sql`.
3. **Manipulasi `shipping_cost` di `create_order_checkout`:**
   - *Solusi:* Menambah tabel `shipping_methods`, manajemen tarif di `AdminSettingsPage.jsx`, dan validasi biaya ongkir di server dalam `0004_functions.sql`.
4. **Error PostgreSQL saat insert/update produk (`specifications: null`, `category_id: ""`, `sku: ""`):**
   - *Solusi:* Normalisasi payload di `productService.js` dan `productAdminService.js` (`specifications` default `{}`, string kosong menjadi `null`).
5. **Filter `categorySlug` + `limit` di `productService.js` tidak akurat di mode Supabase:**
   - *Solusi:* Resolve `category_id` dari `slug` sebelum menjalankan query `.limit(limit)` serta perluas pencarian ke `name`, `short_description`, `description`, `model`, `sku`.
6. **Admin belum bisa melihat file bukti transfer (`payment-proofs` privat) & belum ada upload Storage di produk/kategori/banner/logo:**
   - *Solusi:* Membuat `storageService.js`, preview Signed URL di `AdminPaymentsPage.jsx`, dan upload file + galeri `product_images` di halaman admin.
7. **Menu & halaman yang belum lengkap (`PaymentSuccessPage`, `AdminUsersPage`, `AdminReportsPage`, Logout Admin, Rate Limiting Auth, link `/wishlist`):**
   - *Solusi:* Menambahkan seluruh halaman/menu tersebut, Edge Function `admin-manage-user`, tabel `auth_rate_limits` + proteksi brute-force di `auth-login`/`auth-register`, dan perbaikan link `/account/wishlist` di `Navbar.jsx`.

## Daftar File yang Dibuat / Diubah
- **Database & Edge Functions:** `supabase/schema.sql` (baru), `supabase/migrations/0001_schema.sql` s.d. `0005_storage.sql`, `supabase/seed/0001_seed.sql`, `supabase/functions/auth-register/index.ts`, `supabase/functions/auth-login/index.ts`, `supabase/functions/admin-manage-user/index.ts` (baru).
- **Services & Stores:** `src/services/storageService.js` (baru), `src/services/bannerService.js` (baru), `src/services/shippingService.js` (baru), `src/services/authService.js` (baru), `src/services/cartService.js` (baru), `src/services/reportService.js` (baru), `src/services/productService.js`, `src/services/productAdminService.js`, `src/services/orderService.js`, `src/services/paymentService.js`, `src/stores/authStore.js`, `src/stores/cartStore.js`.
- **Pages & Layouts:** `src/components/layout/Navbar.jsx`, `src/components/layout/Footer.jsx`, `src/components/product/ProductCard.jsx`, `src/layouts/AdminLayout.jsx`, `src/routes/AppRoutes.jsx`, `src/pages/public/HomePage.jsx`, `src/pages/public/ProductListPage.jsx`, `src/pages/public/ProductDetailPage.jsx`, `src/pages/public/PromoPage.jsx`, `src/pages/auth/LoginPage.jsx`, `src/pages/user/CheckoutPage.jsx`, `src/pages/user/OrderSuccessPage.jsx`, `src/pages/user/PaymentPage.jsx`, `src/pages/user/PaymentSuccessPage.jsx` (baru), `src/pages/user/AccountLayout.jsx`, `src/pages/user/AccountProfilePage.jsx`, `src/pages/admin/AdminOverviewPage.jsx`, `src/pages/admin/AdminProductsPage.jsx`, `src/pages/admin/AdminCategoriesPage.jsx`, `src/pages/admin/AdminPaymentsPage.jsx`, `src/pages/admin/AdminUsersPage.jsx` (baru), `src/pages/admin/AdminBannersPage.jsx`, `src/pages/admin/AdminPromotionsPage.jsx`, `src/pages/admin/AdminReportsPage.jsx` (baru), `src/pages/admin/AdminSettingsPage.jsx`.
- **Config & Docs:** `eslint.config.js` (baru), `tests/unit.test.mjs` (baru), `vercel.json` (baru), `package.json`, `README.md`, `ROADMAP.md`, `PROGRESS.md` (baru).
