-- 0003_rls.sql
-- Helper: is_admin() (security definer avoids recursive RLS on profiles)
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.is_active = true
  );
$$;

alter table public.profiles enable row level security;
alter table public.auth_identities enable row level security;
alter table public.auth_rate_limits enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.addresses enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.shipping_methods enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.shipments enable row level security;
alter table public.order_status_history enable row level security;
alter table public.promotions enable row level security;
alter table public.promotion_usages enable row level security;
alter table public.wishlists enable row level security;
alter table public.contact_messages enable row level security;
alter table public.store_settings enable row level security;
alter table public.banners enable row level security;
alter table public.admin_audit_logs enable row level security;

-- profiles
drop policy if exists "profiles select self or admin" on public.profiles;
create policy "profiles select self or admin" on public.profiles for select using (auth.uid() = id or public.is_admin());
drop policy if exists "profiles insert self" on public.profiles;
create policy "profiles insert self" on public.profiles for insert with check (auth.uid() = id and role = 'user' and is_active = true);
drop policy if exists "profiles update self" on public.profiles;
create policy "profiles update self" on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
    and is_active = (select p.is_active from public.profiles p where p.id = auth.uid())
  );
drop policy if exists "profiles admin update" on public.profiles;
create policy "profiles admin update" on public.profiles for update using (public.is_admin()) with check (public.is_admin());

-- auth_identities & auth_rate_limits: service role only (never exposed to public/client)
drop policy if exists "auth_identities none" on public.auth_identities;
create policy "auth_identities none" on public.auth_identities for all using (false) with check (false);
drop policy if exists "auth_rate_limits none" on public.auth_rate_limits;
create policy "auth_rate_limits none" on public.auth_rate_limits for all using (false) with check (false);

-- public catalog read, admin write
drop policy if exists "categories public read" on public.categories;
create policy "categories public read" on public.categories for select using (is_active = true or public.is_admin());
drop policy if exists "categories admin write" on public.categories;
create policy "categories admin write" on public.categories for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products public read" on public.products;
create policy "products public read" on public.products for select using (is_active = true or public.is_admin());
drop policy if exists "products admin write" on public.products;
create policy "products admin write" on public.products for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "product_images public read" on public.product_images;
create policy "product_images public read" on public.product_images for select using (exists (select 1 from public.products p where p.id = product_id and (p.is_active = true or public.is_admin())));
drop policy if exists "product_images admin write" on public.product_images;
create policy "product_images admin write" on public.product_images for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "product_variants public read" on public.product_variants;
create policy "product_variants public read" on public.product_variants for select using (exists (select 1 from public.products p where p.id = product_id and (p.is_active = true or public.is_admin())));
drop policy if exists "product_variants admin write" on public.product_variants;
create policy "product_variants admin write" on public.product_variants for all using (public.is_admin()) with check (public.is_admin());

-- shipping_methods: public read active, admin write
drop policy if exists "shipping_methods public read" on public.shipping_methods;
create policy "shipping_methods public read" on public.shipping_methods for select using (is_active = true or public.is_admin());
drop policy if exists "shipping_methods admin write" on public.shipping_methods;
create policy "shipping_methods admin write" on public.shipping_methods for all using (public.is_admin()) with check (public.is_admin());

-- addresses owner
drop policy if exists "addresses owner" on public.addresses;
create policy "addresses owner" on public.addresses for all using (auth.uid() = user_id or public.is_admin()) with check (auth.uid() = user_id or public.is_admin());

-- carts/cart_items owner
drop policy if exists "carts owner" on public.carts;
create policy "carts owner" on public.carts for all using (auth.uid() = user_id or public.is_admin()) with check (auth.uid() = user_id or public.is_admin());
drop policy if exists "cart_items owner" on public.cart_items;
create policy "cart_items owner" on public.cart_items for all using (
  exists (select 1 from public.carts c where c.id = cart_id and (c.user_id = auth.uid() or public.is_admin()))
) with check (
  exists (select 1 from public.carts c where c.id = cart_id and (c.user_id = auth.uid() or public.is_admin()))
);

-- orders/order_items/payments: read-only for owner; all mutations happen via SECURITY DEFINER RPCs or admin
drop policy if exists "orders select owner admin" on public.orders;
create policy "orders select owner admin" on public.orders for select using (auth.uid() = user_id or public.is_admin());
drop policy if exists "orders insert owner" on public.orders;
drop policy if exists "orders admin update" on public.orders;
create policy "orders admin update" on public.orders for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "order_items select owner admin" on public.order_items;
create policy "order_items select owner admin" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);
drop policy if exists "order_items insert owner" on public.order_items;

drop policy if exists "payments select owner admin" on public.payments;
create policy "payments select owner admin" on public.payments for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);
drop policy if exists "payments insert owner" on public.payments;
drop policy if exists "payments update owner upload" on public.payments;
drop policy if exists "payments admin update" on public.payments;
create policy "payments admin update" on public.payments for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "shipments select owner admin" on public.shipments;
create policy "shipments select owner admin" on public.shipments for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);
drop policy if exists "shipments admin write" on public.shipments;
create policy "shipments admin write" on public.shipments for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "order_status_history select owner admin" on public.order_status_history;
create policy "order_status_history select owner admin" on public.order_status_history for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);
drop policy if exists "order_status_history insert admin owner" on public.order_status_history;
drop policy if exists "order_status_history admin insert" on public.order_status_history;
create policy "order_status_history admin insert" on public.order_status_history for insert with check (public.is_admin());

-- promotions public read active, admin write
drop policy if exists "promotions read" on public.promotions;
create policy "promotions read" on public.promotions for select using (is_active = true or public.is_admin());
drop policy if exists "promotions admin write" on public.promotions;
create policy "promotions admin write" on public.promotions for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "promotion_usages owner admin" on public.promotion_usages;
create policy "promotion_usages owner admin" on public.promotion_usages for select using (auth.uid() = user_id or public.is_admin());
drop policy if exists "promotion_usages insert owner" on public.promotion_usages;

-- wishlists owner
drop policy if exists "wishlists owner" on public.wishlists;
create policy "wishlists owner" on public.wishlists for all using (auth.uid() = user_id or public.is_admin()) with check (auth.uid() = user_id or public.is_admin());

-- contact messages: anyone can insert, admin can read/manage
drop policy if exists "contact_messages insert anyone" on public.contact_messages;
create policy "contact_messages insert anyone" on public.contact_messages for insert with check (
  char_length(trim(name)) >= 2 and char_length(trim(contact_info)) >= 3 and char_length(trim(message)) >= 10
);
drop policy if exists "contact_messages admin read" on public.contact_messages;
create policy "contact_messages admin read" on public.contact_messages for select using (public.is_admin());
drop policy if exists "contact_messages admin update" on public.contact_messages;
create policy "contact_messages admin update" on public.contact_messages for update using (public.is_admin()) with check (public.is_admin());

-- store settings / banners public read, admin write
drop policy if exists "store_settings read" on public.store_settings;
create policy "store_settings read" on public.store_settings for select using (true);
drop policy if exists "store_settings admin write" on public.store_settings;
create policy "store_settings admin write" on public.store_settings for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "banners read" on public.banners;
create policy "banners read" on public.banners for select using (is_active = true or public.is_admin());
drop policy if exists "banners admin write" on public.banners;
create policy "banners admin write" on public.banners for all using (public.is_admin()) with check (public.is_admin());

-- admin audit logs: admin only
drop policy if exists "admin_audit_logs admin read" on public.admin_audit_logs;
create policy "admin_audit_logs admin read" on public.admin_audit_logs for select using (public.is_admin());
drop policy if exists "admin_audit_logs admin insert" on public.admin_audit_logs;
create policy "admin_audit_logs admin insert" on public.admin_audit_logs for insert with check (public.is_admin());
