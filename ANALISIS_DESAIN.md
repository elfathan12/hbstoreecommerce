# Analisis Desain HBSTORE (Phase 1)

## Sumber yang Diperiksa
- Folder proyek: `D:\TUGAS SEMESTER 7\TUGAS SEMESTER 7\E-COMMERCE\TUGAS AKHIR`
- Arsip mockup: `MOCKUP HBSTORE.zip` (15 file PNG, diekstrak ke `mockups/`)
- Dokumen pendukung: `UTS - FIGMA MOCK UP - MUHAMMAD RAFIF ALFATHAN.pdf` (tersedia, belum dianalisis visual mendalam karena keterbatasan tooling teks/PDF di fase ini)

## Daftar Mockup yang Ditemukan
1. `Landing Page.png`
2. `Landing Page 2.png`
3. `Halaman Menu.png` (diasumsikan katalog/daftar produk)
4. `Detail Produk.png`
5. `Halaman Promo.png`
6. `Hasil Pencarian.png`
7. `Keranjang Belanja.png`
8. `Halaman Checkout.png`
9. `Metode Pembayaran.png`
10. `Pembayaran Berhasil.png`
11. `Pesanan Berhasil.png`
12. `Tracking Pesanan.png`
13. `Tentang Kami.png`
14. `Halaman Hubungi Kami.png`
15. `Login dan Register.png`

## Catatan Analisis Visual
- Mockup PNG berhasil ditemukan dan diekstrak.
- Pada sesi ini, model yang aktif tidak dapat membaca konten gambar secara visual, sehingga analisis warna/spacing/komponen per piksel **tidak diambil langsung dari gambar** untuk menghindari klaim yang tidak akurat.
- Struktur halaman dan fitur akan mengacu pada: (1) nama mockup, (2) spesifikasi master prompt HBSTORE, (3) praktik UI e-commerce Apple-store style yang premium/minimalis.
- Saat implementasi UI (Phase 3-4), mockup harus dibuka manual oleh developer/designer untuk mencocokkan layout detail; fitur/halaman dari mockup tidak akan dihilangkan tanpa alasan.

## Struktur Halaman yang Akan Dipertahankan/Dibangun
### Publik
- **Landing Page**: navbar, hero banner (slider 3 banner), kategori Apple, produk unggulan, produk terbaru, promo banner, keunggulan HBSTORE, section ekosistem Apple, footer.
- **Halaman Menu/Katalog (Product Listing)**: grid produk, filter kategori/harga/stok, sorting, pagination/load more.
- **Detail Produk**: galeri, harga/varian dinamis, stok, spesifikasi, deskripsi, garansi, add to cart, buy now, wishlist, produk terkait.
- **Promo**: banner promo + daftar produk/promo aktif dari DB.
- **Hasil Pencarian**: hasil berbasis query (nama/kategori/model/varian/kata kunci), empty state.
- **Tentang Kami**: brand introduction netral (tanpa klaim palsu), nilai layanan, CTA.
- **Hubungi Kami**: form tersimpan ke DB + info kontak dari store settings (tanpa data fiktif hardcoded).

### Auth
- **Login/Register**: username + password saja (sesuai spesifikasi), validasi, error handling, tanpa opsi role admin.

### Transaksi
- **Keranjang Belanja**: item, qty, pilih item, subtotal, validasi stok.
- **Checkout**: alamat, pengiriman (dari konfigurasi admin), voucher, ringkasan, total diverifikasi backend.
- **Metode Pembayaran**: transfer bank manual, instruksi, batas waktu, upload bukti.
- **Pembayaran/Pesanan Berhasil**: konfirmasi status, nomor pesanan, CTA tracking/dashboard.
- **Tracking Pesanan**: timeline status, resi, detail.

### Dashboard
- **User Dashboard**: ringkasan akun, profil, ganti password, alamat, wishlist, riwayat/detail pesanan, status pembayaran/pengiriman, logout.
- **Admin Dashboard (tanpa grafik)**: kartu ringkasan, tabel pesanan terbaru, daftar perlu ditindaklanjuti, sidebar menu manajemen.

## Gap Mockup vs Kebutuhan Final (akan ditambahkan saat implementasi)
Mockup tidak menunjukkan secara eksplisit, tetapi wajib dibangun:
- Dashboard user lengkap (profil/alamat/wishlist/riwayat).
- Dashboard admin lengkap (produk/kategori/pesanan/pembayaran/pengguna/promo/laporan/pengaturan).
- Manajemen varian produk, upload gambar multi-file, store settings, voucher/promo management.
- State auth/role-based access, empty state, loading, error state.

## Keputusan Desain Awal
- Gaya: premium, minimalis, whitespace lega, ala Apple Store (inspirasi, bukan salinan).
- Warna: putih/off-white/charcoal + aksen ungu `#5B3CC4` (sesuai brand guideline awal).
- Font: Inter / Plus Jakarta Sans.
- Komponen: konsisten, radius halus, shadow tipis, animasi halus.
- Tidak ada rating palsu, tidak ada data bisnis palsu, tidak ada grafik admin.
- Produk demo (jika dipakai untuk preview UI) harus berlabel DEMO dan dipisah dari data transaksi nyata.
