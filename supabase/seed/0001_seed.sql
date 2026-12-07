-- seed/0001_seed.sql
-- Minimal safe seed (no fake products, no fake transactions, no fake bank/contact details). Run after migrations.
insert into public.store_settings (store_name, store_tagline, store_description, payment_instructions, shipping_info, footer_text)
select 'HBSTORE', 'Premium Apple Products', 'Toko online khusus produk Apple dan aksesoris pilihan.', 'Silakan transfer sesuai total pesanan lalu unggah bukti pembayaran melalui halaman pesanan Anda.', 'Pengiriman diproses setelah pembayaran terverifikasi admin.', 'HBSTORE — Toko online khusus produk Apple.'
where not exists (select 1 from public.store_settings);

insert into public.categories (name, slug, description, sort_order, is_active, image_url)
values
  ('iPhone', 'iphone', 'Smartphone Apple untuk kebutuhan harian dan profesional.', 1, true, '/assets/photos/categories/category-iphone.webp'),
  ('iPad', 'ipad', 'Tablet Apple untuk kerja, belajar, dan kreativitas.', 2, true, '/assets/photos/categories/category-ipad.webp'),
  ('MacBook', 'macbook', 'Laptop Apple untuk produktivitas dan performa.', 3, true, '/assets/photos/categories/category-macbook.webp'),
  ('Apple Watch', 'apple-watch', 'Jam pintar Apple untuk gaya hidup aktif.', 4, true, '/assets/photos/categories/category-watch.webp'),
  ('AirPods', 'airpods', 'Audio nirkabel premium dari Apple.', 5, true, '/assets/photos/categories/category-airpods.webp'),
  ('Accessories', 'accessories', 'Aksesoris pelengkap perangkat Apple.', 6, true, '/assets/photos/categories/category-accessories.webp')
on conflict (slug) do nothing;

insert into public.shipping_methods (code, name, courier, eta, cost, sort_order, is_active)
values
  ('regular', 'Reguler', 'Kurir Reguler', '2-4 hari kerja', 25000, 1, true),
  ('express', 'Express', 'Kurir Express', '1-2 hari kerja', 50000, 2, true),
  ('pickup', 'Ambil di Toko', 'Pickup', 'Sesuai jadwal konfirmasi', 0, 3, true)
on conflict (code) do nothing;
