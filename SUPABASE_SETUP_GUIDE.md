# Panduan Setup Supabase HBSTORE (Pemula)

Panduan ini untuk menghubungkan proyek HBSTORE ke Supabase dari nol. Ikuti urut dari atas ke bawah.

## Yang perlu disiapkan
- Akun Supabase (gratis)
- Project HBSTORE sudah dibuka di VS Code / OpenCode
- Node.js sudah terpasang

## 1. Buat Project Supabase
1. Buka https://supabase.com dan klik **Start your project** / **Sign In**.
2. Login (bisa pakai GitHub).
3. Di dashboard, klik **New project**.
4. Pilih **Organization**.
5. Isi:
   - **Project name:** `hbstore` (atau nama lain)
   - **Database password:** buat password kuat, simpan di tempat aman (jangan kirim ke chat/AI).
   - **Region:** pilih yang dekat (mis. Singapore).
6. Klik **Create new project** dan tunggu sampai status project siap.

## 2. Ambil URL & API Key (untuk Frontend)
1. Di project Supabase, buka **Project Settings** (ikon gear kiri bawah).
2. Buka menu **API**.
3. Salin:
   - **Project URL** → contoh: `https://xxxxx.supabase.co`
   - **Publishable / anon public key** → key publik untuk frontend.

**Penting keamanan:**
- Yang boleh masuk ke frontend (`.env.local`): `Project URL` dan `anon/publishable key`.
- Yang TIDAK boleh masuk frontend / GitHub / chat: `service_role key` dan password database.
- `service_role` hanya dipakai nanti untuk Edge Functions (server-side).

## 3. Isi `.env.local` di Project
1. Di folder project, copy file `.env.example` menjadi `.env.local`.
2. Buka `.env.local` lalu isi:

```env
VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=ISI_ANON_ATAU_PUBLISHABLE_KEY
VITE_APP_NAME=HBSTORE
```

3. Simpan file.
4. Restart `npm run dev` jika sedang berjalan.

> `.env.local` sudah di-ignore oleh Git (`.gitignore`), jadi aman tidak ikut ke GitHub.

## 4. Jalankan Database Schema (SQL)
HBSTORE sudah menyiapkan SQL migration di folder `supabase/migrations/`.

### Cara termudah (SQL Editor Supabase)
1. Di Supabase dashboard, buka **SQL Editor**.
2. Klik **New query**.
3. Jalankan file migration **sesuai urutan** (copy isi file → paste → Run):
   1. `supabase/migrations/0001_schema.sql`
   2. `supabase/migrations/0002_orders_payments.sql`
   3. `supabase/migrations/0003_rls.sql`
   4. `supabase/migrations/0004_functions.sql`
   5. `supabase/migrations/0005_storage.sql`
   6. `supabase/seed/0001_seed.sql` (opsional, data contoh)
4. Pastikan tidak ada error merah.

### Cek berhasil
- Buka **Table Editor** di Supabase.
- Pastikan tabel muncul: `profiles`, `categories`, `products`, `product_variants`, `orders`, `order_items`, `payments`, `banners`, `promotions`, `store_settings`, dll.

## 5. Cek Storage Buckets
Migration `0005_storage.sql` membuat bucket:
- `product-images` (public)
- `banners` (public)
- `avatars` (private)
- `payment-proofs` (private)

Cara cek:
1. Buka menu **Storage** di Supabase.
2. Pastikan 4 bucket di atas ada.
3. Jika belum ada, jalankan ulang `0005_storage.sql` atau buat manual dengan nama yang sama.

## 6. Deploy Edge Functions (Wajib untuk Login Username + Password)
HBSTORE memakai Edge Functions agar login/register username-only tetap aman (tidak expose service role ke frontend).

Function yang harus di-deploy:
- `auth-register`
- `auth-login`
- `admin-manage-user`

### Langkah (pakai Supabase CLI)
1. Install/login CLI:
```bash
npx supabase login
npx supabase link --project-ref <PROJECT_REF>
```
2. Set secrets server-side (jalankan di terminal lokal, jangan commit):
```bash
npx supabase secrets set SUPABASE_URL=https://<PROJECT_REF>.supabase.co SUPABASE_ANON_KEY=<ANON_KEY> SUPABASE_SERVICE_ROLE_KEY=<SERVICE_ROLE_KEY>
```
3. Deploy functions:
```bash
npx supabase functions deploy auth-register --no-verify-jwt
npx supabase functions deploy auth-login --no-verify-jwt
npx supabase functions deploy admin-manage-user --no-verify-jwt
```

> `SERVICE_ROLE_KEY` ambil dari Project Settings > API (rahasia). Jangan masukkan ke `.env.local` frontend.

## 7. Buat Admin Pertama (Aman)
Registrasi publik selalu membuat akun `user` (bukan admin).

1. Jalankan web (`npm run dev`).
2. Buka `/register` dan buat akun admin pertama (contoh username: `adminhb`).
3. Di Supabase SQL Editor, jalankan:

```sql
update public.profiles
set role = 'admin', updated_at = now()
where username = 'adminhb';
```

4. Logout lalu login lagi. Akun akan masuk ke `/admin`.

## 8. Uji Koneksi
1. Jalankan:
```bash
npm run dev
```
2. Buka URL lokal (biasanya `http://localhost:5173`).
3. Cek:
   - Banner iPhone 18 tampil di homepage.
   - Register/login berhasil.
   - Admin bisa buka `/admin`.
   - Admin bisa tambah kategori/produk/banner.
   - Gambar upload masuk ke Supabase Storage.
   - Checkout membuat order di tabel `orders`.

## 9. Jika Ada Error
- **"Invalid API key" / data tidak muncul:** cek `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
- **Login gagal:** pastikan Edge Functions sudah di-deploy dan secrets sudah diset.
- **RLS error / permission denied:** pastikan `0003_rls.sql` sudah dijalankan dan user login dengan role yang benar.
- **Upload gagal:** pastikan bucket ada dan policy storage (`0005_storage.sql`) sudah jalan.
- **Perubahan env tidak terbaca:** stop lalu jalankan ulang `npm run dev`.

## 10. Checklist Aman Sebelum Deploy
- [ ] `.env.local` tidak ter-commit.
- [ ] Tidak ada `service_role` di kode frontend.
- [ ] RLS aktif.
- [ ] Bucket private untuk `payment-proofs`.
- [ ] Register publik hanya membuat role `user`.
- [ ] Build lolos (`npm run build`).
