-- 0005_storage.sql
-- Storage buckets (run in Supabase SQL editor / migration)
insert into storage.buckets (id, name, public)
values
  ('product-images', 'product-images', true),
  ('banners', 'banners', true),
  ('avatars', 'avatars', false),
  ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

-- Public read for product-images and banners; admin write/delete
drop policy if exists "Public read product images" on storage.objects;
create policy "Public read product images" on storage.objects for select using (bucket_id in ('product-images','banners'));

drop policy if exists "Admin manage product images" on storage.objects;
create policy "Admin manage product images" on storage.objects for all
  using (bucket_id in ('product-images','banners') and public.is_admin())
  with check (bucket_id in ('product-images','banners') and public.is_admin());

-- Avatars: owner only (+ admin read)
drop policy if exists "Avatar owner read" on storage.objects;
create policy "Avatar owner read" on storage.objects for select using (bucket_id = 'avatars' and (auth.uid()::text = (storage.foldername(name))[1] or public.is_admin()));
drop policy if exists "Avatar owner write" on storage.objects;
create policy "Avatar owner write" on storage.objects for insert with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
drop policy if exists "Avatar owner update" on storage.objects;
create policy "Avatar owner update" on storage.objects for update using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
drop policy if exists "Avatar owner delete" on storage.objects;
create policy "Avatar owner delete" on storage.objects for delete using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

-- Payment proofs: owner upload/read own, admin read/manage
drop policy if exists "Payment proof owner insert" on storage.objects;
create policy "Payment proof owner insert" on storage.objects for insert with check (bucket_id = 'payment-proofs' and auth.uid()::text = (storage.foldername(name))[1]);
drop policy if exists "Payment proof owner read" on storage.objects;
create policy "Payment proof owner read" on storage.objects for select using (bucket_id = 'payment-proofs' and (auth.uid()::text = (storage.foldername(name))[1] or public.is_admin()));
drop policy if exists "Payment proof admin delete" on storage.objects;
create policy "Payment proof admin delete" on storage.objects for delete using (bucket_id = 'payment-proofs' and public.is_admin());
