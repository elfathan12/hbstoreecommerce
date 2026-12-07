# Brand Guidelines HBSTORE

## 1. Brand
- **Nama**: HBSTORE
- **Jenis**: Toko online khusus produk Apple (iPhone, iPad, Mac, Watch, AirPods, Apple TV, aksesoris Apple).
- **Posisi brand**: Premium, minimalis, modern, terpercaya.
- **Batasan**: HBSTORE adalah brand sendiri. Bukan Apple, bukan Apple Authorized Reseller/distributor resmi (tanpa bukti). Logo Apple tidak digunakan sebagai logo HBSTORE.

## 2. Logo (Phase 2 — dibuat)
Aset SVG (lokal):
- `public/assets/branding/logo-primary.svg` (utama, stacked mark+wordmark)
- `public/assets/branding/logo-horizontal.svg` (mark + wordmark + tagline)
- `public/assets/branding/logo-wordmark.svg` (teks HBSTORE)
- `public/assets/branding/logo-mark.svg` (monogram HB pada rounded square)
- `public/assets/branding/logo-light.svg` (untuk background gelap)
- `public/assets/branding/logo-dark.svg` (untuk background terang)
- `public/assets/branding/favicon.svg` (ikon browser)
- `public/assets/branding/brand-cover.svg` (cover identitas)

Keputusan desain:
- Monogram "HB" geometris di dalam rounded square gelap + aksen dot ungu sebagai signature.
- Wordmark "HB" bold + "STORE" medium untuk kontras hierarki.
- Tagline "PREMIUM APPLE PRODUCTS" kecil, letter-spaced.
- Tidak meniru logo Apple / brand lain.

Aturan penggunaan:
- Jaga clear space minimal setinggi huruf "H" pada mark.
- Jangan distorsi, ubah proporsi, atau tambah efek berat/glow.
- Gunakan `logo-light.svg` di background gelap, `logo-dark.svg` di background terang.
- Jangan letakkan logo di atas area ramai tanpa container/padding.

## 3. Warna
| Token | Hex | Penggunaan |
|---|---|---|
| White | `#FFFFFF` | Background utama |
| Off White | `#F7F7F8` | Section/background lembut |
| Charcoal | `#171717` | Teks utama / CTA gelap |
| Dark Gray | `#333333` | Teks sekunder |
| Soft Gray | `#EDEDEF` | Border/divider/surface |
| Accent Purple | `#5B3CC4` | Aksen brand, link aktif, highlight |
| Accent Purple Light | `#8B6CE6` | Gradient accent (terbatas) |

Catatan: aksen ungu digunakan secukupnya agar tetap premium. Gradient hanya halus pada accent/detail, bukan background ramai.

## 4. Tipografi
- **Primary**: Inter
- **Alternative**: Plus Jakarta Sans
- **Heading**: 600–700, tracking rapat, hierarki jelas.
- **Body**: 400–500, line-height 1.5–1.7.
- Minimum body mobile 14px (prefer 15–16px). Tombol/label 13–15px.

## 5. Gaya UI
- Minimalis, whitespace lega, grid rapi, visual hierarchy kuat.
- Radius halus (8–16px), shadow tipis, border halus.
- Animasi halus (150–250ms), tidak mengganggu.
- Hindari: gradient berlebihan, neon, shadow tebal, badge ramai, layout padat.

## 6. Gaya Visual & Aset
- Banner menggunakan komposisi SVG vektor premium (device shapes generik, abstrak, tipografi kuat).
- **Penting**: banner/ilustrasi adalah visual ilustratif, **bukan foto produk aktual yang dijual**. Foto produk aktual diunggah via dashboard admin.
- Tidak ada logo Apple/gambar produk trademarked yang disalin. Device shapes dibuat generik.
- Semua aset lokal di `public/assets/` (tanpa URL eksternal).

### Aset yang dibuat (Phase 2)
**Branding** (`public/assets/branding/`): logo-primary, logo-horizontal, logo-wordmark, logo-mark, logo-light, logo-dark, favicon, brand-cover (SVG).

**Banners** (`public/assets/banners/`):
- `hero-iphone.svg` + `hero-iphone-mobile.svg` (iPhone Collection)
- `hero-macbook.svg` + `hero-macbook-mobile.svg` (MacBook Collection)
- `hero-ecosystem.svg` + `hero-ecosystem-mobile.svg` (Apple Ecosystem)
- `promo-banner.svg`, `about-banner.svg`

**Kategori** (`public/assets/categories/`): category-iphone, category-ipad, category-macbook, category-watch, category-airpods, category-accessories (SVG).

**Ilustrasi** (`public/assets/illustrations/`): empty-cart, empty-state, ecosystem (SVG).

**Preview**: `public/preview/index.html` (halaman lokal untuk meninjau semua aset).

## 7. Komponen UI (standar)
- **Button**: primary (charcoal), secondary (outline), accent (ungu, terbatas); state hover/focus/disabled jelas.
- **Input**: border soft gray, focus ring accent subtle, error message jelas.
- **Card produk**: image, nama, varian singkat, harga/promo, badge diskon (jika valid), wishlist, detail.
- **Badge**: hanya untuk info valid (Promo, Stok Menipis, Habis, DEMO).
- **Navbar/Footer**: konsisten di semua halaman.

## 8. Tone of Voice
- Jelas, profesional, ramah, tidak berlebihan.
- Tidak mengarang fakta bisnis (alamat, sejarah, pengalaman, nomor resmi) bila belum diatur.
- Tidak mengklaim authorized reseller/afiliasi Apple.

## 9. Catatan Teknis
- Format utama: SVG (tajam di semua ukuran, ringan).
- Favicon SVG dibuat; export PNG/ICO dapat ditambahkan saat Phase 3 (build app).
- Font di SVG merujuk ke Inter/Plus Jakarta Sans; saat implementasi web, font akan di-load via project.
- Preview aset: buka `public/preview/index.html` di browser.
