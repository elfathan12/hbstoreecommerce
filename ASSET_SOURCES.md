# Asset Sources & Licenses (Phase 2 Revision)

## Ringkasan
- Logo HBSTORE: orisinal (SVG buatan proyek). Tidak menggunakan logo Apple.
- Banner/kategori/supporting: **komposisi lokal** menggunakan **foto produk asli** yang diunduh dari Unsplash/Pexels (lisensi bebas pakai), lalu disusun menjadi banner WebP dengan layout premium.
- Semua file disimpan lokal di `public/assets/`. Tidak ada URL eksternal sebagai sumber runtime website.
- Mockup asli di `mockups/` tidak diubah.

## Foto Sumber (diunduh lokal)
> Catatan: Foto-foto ini adalah foto produk/teknologi nyata dari fotografer di Unsplash/Pexels. Digunakan sebagai visual promosi/placeholder akademik; bukan foto inventaris toko HBSTORE.

| File lokal (raw) | Sumber | Photographer / Page | Lisensi | Catatan penggunaan |
|---|---|---|---|---|
| `public/assets/photos/raw/iphone-omilaev-lDWTfYhZ85w.jpg` | Unsplash (ID: `lDWTfYhZ85w`) | Igor Omilaev â€” https://unsplash.com/photos/lDWTfYhZ85w | Unsplash License (free to use) | Foto iPhone (2 iPhone side-by-side). Dipakai untuk banner promo & kategori iPhone. |
| `public/assets/photos/raw/iphone-thai-nguyen-AKEt_HWjd34.jpg` | Unsplash (ID: `AKEt_HWjd34`) | Thai Nguyen â€” https://unsplash.com/photos/AKEt_HWjd34 | Unsplash License (free to use) | Foto iPhone di tangan. Dipakai untuk hero iPhone & supporting. |
| `public/assets/photos/raw/macbook-pexels-303383.jpg` | Pexels (ID: 303383) | Pexels â€” https://www.pexels.com/photo/turned-on-macbook-pro-303383/ | Pexels License (free to use) | MacBook on desk. Dipakai untuk hero MacBook. |
| `public/assets/photos/raw/macbook-pexels-12985958.jpg` | Pexels (ID: 12985958) | Efrem Efre â€” https://www.pexels.com/photo/a-silver-macbook-air-in-close-up-shot-12985958/ | Pexels License (free to use) | MacBook close-up. Dipakai untuk about banner, kategori MacBook, supporting. |
| `public/assets/photos/raw/ipad-pexels-1334597.jpg` | Pexels (ID: 1334597) | Pexels â€” https://www.pexels.com/photo/turned-on-ipad-1334597/ | Pexels License (free to use) | iPad. Dipakai untuk kategori iPad. |
| `public/assets/photos/raw/watch-unsplash-IGO10LkxP_g.jpg` | Pexels (ID: 437037) | Pexels â€” https://unsplash.com/photos/IGO10LkxP_g | Pexels License (free to use) | Apple Watch/wristwatch style. Dipakai untuk kategori Watch. |
| `public/assets/photos/raw/airpods-pexels-3825517.jpg` | Pexels (ID: 3825517) | Ready Made â€” https://www.pexels.com/photo/white-apple-earpods-on-white-surface-3825517/ | Pexels License (free to use) | AirPods. Dipakai untuk kategori AirPods. |
| `public/assets/photos/raw/accessories-pexels-7742585.jpg` | Pexels (ID: 7742585) | Pexels â€” https://www.pexels.com/photo/white-usb-cable-on-white-surface-7742585/ | Pexels License (free to use) | Aksesoris/kabel. Dipakai untuk kategori Accessories. |
| `public/assets/photos/raw/ecosystem-pexels-6212801.jpg` | Pexels (ID: 6212801) | Pexels â€” https://www.pexels.com/photo/iphone-macbook-air-airpods-and-apple-watch-6212801/ | Pexels License (free to use) | Set produk Apple (ekosistem). Dipakai untuk hero ecosystem & supporting. |

## Lisensi (ringkas)
- **Unsplash License**: https://unsplash.com/license â€” bebas digunakan untuk komersial/non-komersial, tidak perlu izin/atribusi (atribusi tetap dicantumkan sebagai apresiasi). Tidak boleh menjual foto tanpa modifikasi signifikan/kompilasi.
- **Pexels License**: https://www.pexels.com/license/ â€” bebas digunakan, modifikasi diperbolehkan, atribusi tidak wajib (dicantumkan). Tidak boleh menjual ulang foto apa adanya.

## Aset Turunan (hasil komposisi lokal)
Dibuat dengan script Python + Pillow (`scripts/make_assets.py`, `scripts/make_supporting.py`), output WebP:
- `public/assets/photos/banners/` â€” hero-iphone, hero-macbook, hero-ecosystem (+mobile), promo-banner, about-banner.
- `public/assets/photos/categories/` â€” category-iphone/ipad/macbook/watch/airpods/accessories.
- `public/assets/photos/supporting/` â€” about-hero-photo, empty-cart-photo, empty-orders-photo, empty-wishlist-photo.

## Batasan / Kejujuran
- Foto sumber adalah foto nyata dari Unsplash/Pexels, **bukan foto inventaris aktual HBSTORE**. Foto produk aktual toko akan diunggah admin melalui dashboard.
- Komposisi banner (teks/layout/overlay) dibuat lokal untuk kebutuhan HBSTORE; tidak mengklaim afiliasi Apple.
- Saya tidak menggunakan image-generation tool untuk menghasilkan foto realistis; saya menggunakan foto nyata berlisensi + komposisi layout.
