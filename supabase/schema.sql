-- HBSTORE Consolidated Schema + RLS + Functions + Storage + Safe Seed
-- Generated for one-shot execution in Supabase SQL Editor.

-- 0001_schema.sql
-- HBSTORE core schema
create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  full_name text,
  phone text,
  avatar_url text,
  role text not null default 'user' check (role in ('user','admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_role_idx on public.profiles(role);
create index if not exists profiles_active_idx on public.profiles(is_active);
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();

-- Private username mapping (NOT exposed to public). Used by Edge Functions only.
create table if not exists public.auth_identities (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  auth_email text not null unique,
  created_at timestamptz not null default now()
);

-- Private rate limiting store for Edge Functions (auth-login / auth-register)
create table if not exists public.auth_rate_limits (
  key text primary key,
  attempts int not null default 0,
  window_started_at timestamptz not null default now(),
  blocked_until timestamptz,
  updated_at timestamptz not null default now()
);

-- Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists categories_active_sort_idx on public.categories(is_active, sort_order);
drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at before update on public.categories for each row execute function public.set_updated_at();

-- Products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  brand text not null default 'Apple',
  model text,
  condition text,
  battery_health int check (battery_health is null or (battery_health >= 0 and battery_health <= 100)),
  storage_capacity text,
  color text,
  short_description text,
  description text,
  base_price numeric(12,2) not null default 0 check (base_price >= 0),
  sale_price numeric(12,2),
  sku text unique,
  stock int not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  is_featured boolean not null default false,
  is_new boolean not null default false,
  warranty_info text,
  specifications jsonb not null default '{}'::jsonb,
  main_image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_sale_price_check check (sale_price is null or sale_price >= 0)
);
alter table public.products add column if not exists brand text not null default 'Apple';
alter table public.products add column if not exists model text;
alter table public.products add column if not exists condition text;
alter table public.products add column if not exists battery_health int;
alter table public.products add column if not exists storage_capacity text;
alter table public.products add column if not exists color text;

create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_active_idx on public.products(is_active);
create index if not exists products_featured_idx on public.products(is_featured);
create index if not exists products_created_idx on public.products(created_at desc);
drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at before update on public.products for each row execute function public.set_updated_at();

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  sort_order int not null default 0,
  alt_text text,
  created_at timestamptz not null default now()
);
create index if not exists product_images_product_idx on public.product_images(product_id);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_name text not null,
  color text,
  storage_capacity text,
  condition text,
  battery_health int check (battery_health is null or (battery_health >= 0 and battery_health <= 100)),
  ram text,
  chip text,
  screen_size text,
  connectivity text,
  other_config text,
  sku text unique,
  price numeric(12,2) not null default 0 check (price >= 0),
  sale_price numeric(12,2),
  stock int not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.product_variants add column if not exists condition text;
alter table public.product_variants add column if not exists battery_health int;

create index if not exists product_variants_product_idx on public.product_variants(product_id);
drop trigger if exists trg_product_variants_updated_at on public.product_variants;
create trigger trg_product_variants_updated_at before update on public.product_variants for each row execute function public.set_updated_at();

-- Addresses
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text,
  recipient_name text not null,
  phone text not null,
  address_line text not null,
  city text not null,
  province text not null,
  postal_code text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists addresses_user_idx on public.addresses(user_id);
drop trigger if exists trg_addresses_updated_at on public.addresses;
create trigger trg_addresses_updated_at before update on public.addresses for each row execute function public.set_updated_at();

-- Carts
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_carts_updated_at on public.carts;
create trigger trg_carts_updated_at before update on public.carts for each row execute function public.set_updated_at();

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete cascade,
  quantity int not null check (quantity > 0),
  is_selected boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, product_id, variant_id)
);
create index if not exists cart_items_cart_idx on public.cart_items(cart_id);
drop trigger if exists trg_cart_items_updated_at on public.cart_items;
create trigger trg_cart_items_updated_at before update on public.cart_items for each row execute function public.set_updated_at();


-- 0002_orders_payments.sql
create table if not exists public.shipping_methods (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  courier text,
  eta text,
  cost numeric(12,2) not null default 0 check (cost >= 0),
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_shipping_methods_updated_at on public.shipping_methods;
create trigger trg_shipping_methods_updated_at before update on public.shipping_methods for each row execute function public.set_updated_at();

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'awaiting_payment' check (status in ('awaiting_payment','awaiting_verification','confirmed','processing','shipped','completed','cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','pending_verification','paid','rejected','cancelled','refunded')),
  subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
  shipping_cost numeric(12,2) not null default 0 check (shipping_cost >= 0),
  discount_amount numeric(12,2) not null default 0 check (discount_amount >= 0),
  total numeric(12,2) not null default 0 check (total >= 0),
  voucher_code text,
  shipping_method text,
  shipping_courier text,
  shipping_address_snapshot jsonb not null default '{}'::jsonb,
  notes text,
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders(user_id);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists orders_created_idx on public.orders(created_at desc);
drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at before update on public.orders for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  variant_name text,
  sku text,
  unit_price numeric(12,2) not null,
  quantity int not null check (quantity > 0),
  line_total numeric(12,2) not null,
  image_url text,
  created_at timestamptz not null default now()
);
create index if not exists order_items_order_idx on public.order_items(order_id);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  method text not null default 'bank_transfer',
  bank_name text,
  account_number text,
  account_name text,
  amount numeric(12,2) not null,
  status text not null default 'unpaid' check (status in ('unpaid','pending_verification','paid','rejected','cancelled','refunded')),
  proof_url text,
  paid_at timestamptz,
  verified_at timestamptz,
  verified_by uuid references public.profiles(id) on delete set null,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payments_status_idx on public.payments(status);
drop trigger if exists trg_payments_updated_at on public.payments;
create trigger trg_payments_updated_at before update on public.payments for each row execute function public.set_updated_at();

create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  courier text,
  tracking_number text,
  shipping_status text not null default 'pending',
  shipped_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_shipments_updated_at on public.shipments;
create trigger trg_shipments_updated_at before update on public.shipments for each row execute function public.set_updated_at();

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status text,
  to_status text not null,
  note text,
  changed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists osh_order_idx on public.order_status_history(order_id);

-- Promotions / vouchers
create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique,
  description text,
  type text not null default 'percentage' check (type in ('percentage','fixed','banner')),
  discount_percent numeric(5,2),
  discount_amount numeric(12,2),
  min_purchase numeric(12,2) not null default 0,
  max_uses int,
  used_count int not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  applies_to text not null default 'all',
  target_ids uuid[],
  banner_image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_promotions_updated_at on public.promotions;
create trigger trg_promotions_updated_at before update on public.promotions for each row execute function public.set_updated_at();

create table if not exists public.promotion_usages (
  id uuid primary key default gen_random_uuid(),
  promotion_id uuid not null references public.promotions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  used_at timestamptz not null default now()
);

-- Wishlists, messages, store settings, banners, audit logs
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, product_id)
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_info text not null,
  subject text not null,
  message text not null,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  id uuid primary key default gen_random_uuid(),
  store_name text not null default 'HBSTORE',
  store_tagline text,
  store_description text,
  logo_url text,
  whatsapp text,
  email text,
  address text,
  bank_name text,
  bank_account_number text,
  bank_account_name text,
  payment_instructions text,
  shipping_info text,
  footer_text text,
  instagram_url text,
  tiktok_url text,
  hero_banners jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_store_settings_updated_at on public.store_settings;
create trigger trg_store_settings_updated_at before update on public.store_settings for each row execute function public.set_updated_at();

create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  image_url text not null,
  mobile_image_url text,
  cta_label text,
  cta_link text,
  placement text not null default 'home_hero',
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_banners_updated_at on public.banners;
create trigger trg_banners_updated_at before update on public.banners for each row execute function public.set_updated_at();

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_table text,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_logs_created_idx on public.admin_audit_logs(created_at desc);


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


-- 0004_functions.sql
-- Preview voucher validity & discount server-side without consuming usage
create or replace function public.validate_voucher_preview(
  p_code text,
  p_subtotal numeric
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_promo record;
  v_discount numeric(12,2) := 0;
begin
  if v_code = '' then
    return jsonb_build_object('valid', false, 'error', 'Kode voucher wajib diisi.');
  end if;

  select * into v_promo from public.promotions
  where upper(code) = v_code
    and is_active = true
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at >= now());

  if not found then
    return jsonb_build_object('valid', false, 'error', 'Kode voucher tidak ditemukan atau sudah tidak berlaku.');
  end if;

  if v_promo.min_purchase is not null and coalesce(p_subtotal, 0) < v_promo.min_purchase then
    return jsonb_build_object('valid', false, 'error', 'Minimal belanja untuk voucher ini adalah Rp ' || to_char(v_promo.min_purchase, 'FM999G999G999G990') || '.');
  end if;

  if v_promo.max_uses is not null and v_promo.used_count >= v_promo.max_uses then
    return jsonb_build_object('valid', false, 'error', 'Kuota voucher sudah habis.');
  end if;

  if v_promo.type = 'percentage' and v_promo.discount_percent is not null then
    v_discount := round(coalesce(p_subtotal, 0) * (v_promo.discount_percent / 100.0), 2);
  elsif v_promo.type = 'fixed' and v_promo.discount_amount is not null then
    v_discount := v_promo.discount_amount;
  end if;

  if v_discount > coalesce(p_subtotal, 0) then
    v_discount := coalesce(p_subtotal, 0);
  end if;

  return jsonb_build_object(
    'valid', true,
    'code', v_promo.code,
    'name', v_promo.name,
    'type', v_promo.type,
    'discount_amount', v_discount
  );
end;
$$;

-- Atomic checkout/order creation (validates stock, prices, shipping, and voucher server-side)
drop function if exists public.create_order_checkout(jsonb, jsonb, jsonb, text);
create or replace function public.create_order_checkout(
  p_items jsonb,
  p_shipping jsonb default '{}'::jsonb,
  p_voucher jsonb default null,
  p_notes text default null,
  p_clear_cart boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_profile record;
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric(12,2) := 0;
  v_shipping_cost numeric(12,2) := 0;
  v_shipping_method_name text;
  v_shipping_courier text;
  v_shipping_row record;
  v_discount numeric(12,2) := 0;
  v_total numeric(12,2) := 0;
  v_item jsonb;
  v_product record;
  v_variant record;
  v_qty int;
  v_unit_price numeric(12,2);
  v_name text;
  v_variant_name text;
  v_image text;
  v_sku text;
  v_voucher_code text := null;
  v_promo record;
  v_bank record;
  v_cart_id uuid;
begin
  if v_user_id is null then
    raise exception 'Unauthorized';
  end if;

  select * into v_profile from public.profiles where id = v_user_id;
  if not found or v_profile.is_active = false then
    raise exception 'Akun tidak aktif.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang kosong.';
  end if;

  -- Server-side shipping validation via shipping_methods table
  if coalesce(p_shipping->>'shipping_method_id', '') <> '' then
    select * into v_shipping_row
    from public.shipping_methods
    where id = (p_shipping->>'shipping_method_id')::uuid and is_active = true;
    if not found then
      raise exception 'Metode pengiriman tidak ditemukan atau tidak aktif.';
    end if;
    v_shipping_cost := greatest(0, v_shipping_row.cost);
    v_shipping_method_name := v_shipping_row.name;
    v_shipping_courier := coalesce(v_shipping_row.courier, v_shipping_row.name);
  elsif coalesce(p_shipping->>'code', '') <> '' then
    select * into v_shipping_row
    from public.shipping_methods
    where code = (p_shipping->>'code') and is_active = true;
    if not found then
      raise exception 'Metode pengiriman tidak valid.';
    end if;
    v_shipping_cost := greatest(0, v_shipping_row.cost);
    v_shipping_method_name := v_shipping_row.name;
    v_shipping_courier := coalesce(v_shipping_row.courier, v_shipping_row.name);
  else
    raise exception 'Metode pengiriman wajib dipilih.';
  end if;

  v_order_number := 'HB-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));

  insert into public.orders (
    user_id, order_number, status, payment_status,
    subtotal, shipping_cost, discount_amount, total,
    shipping_method, shipping_courier, shipping_address_snapshot, notes
  )
  values (
    v_user_id, v_order_number, 'awaiting_payment', 'unpaid',
    0, v_shipping_cost, 0, 0,
    v_shipping_method_name, v_shipping_courier, coalesce(p_shipping->'address', '{}'::jsonb), p_notes
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'quantity')::int;
    if v_qty is null or v_qty < 1 then
      raise exception 'Jumlah item tidak valid.';
    end if;

    select * into v_product from public.products where id = (v_item->>'product_id')::uuid and is_active = true for update;
    if not found then raise exception 'Produk tidak ditemukan atau tidak aktif.'; end if;

    if coalesce(v_item->>'variant_id','') <> '' then
      select * into v_variant from public.product_variants where id = (v_item->>'variant_id')::uuid and product_id = v_product.id and is_active = true for update;
      if not found then raise exception 'Varian tidak ditemukan.'; end if;
      if v_variant.stock < v_qty then raise exception 'Stok varian % tidak mencukupi.', v_variant.variant_name; end if;
      v_unit_price := case when v_variant.sale_price is not null and v_variant.sale_price > 0 and v_variant.sale_price < v_variant.price then v_variant.sale_price else v_variant.price end;
      v_name := v_product.name;
      v_variant_name := v_variant.variant_name;
      v_sku := coalesce(v_variant.sku, v_product.sku);
      v_image := v_product.main_image_url;
      update public.product_variants set stock = stock - v_qty where id = v_variant.id;
    else
      if exists (select 1 from public.product_variants pv where pv.product_id = v_product.id and pv.is_active = true) then
        raise exception 'Produk % membutuhkan pemilihan varian.', v_product.name;
      end if;
      if v_product.stock < v_qty then raise exception 'Stok produk % tidak mencukupi.', v_product.name; end if;
      v_unit_price := case when v_product.sale_price is not null and v_product.sale_price > 0 and v_product.sale_price < v_product.base_price then v_product.sale_price else v_product.base_price end;
      v_name := v_product.name;
      v_variant_name := null;
      v_sku := v_product.sku;
      v_image := v_product.main_image_url;
      update public.products set stock = stock - v_qty where id = v_product.id;
    end if;

    insert into public.order_items (order_id, product_id, variant_id, product_name, variant_name, sku, unit_price, quantity, line_total, image_url)
    values (
      v_order_id, v_product.id,
      case when coalesce(v_item->>'variant_id','')='' then null else (v_item->>'variant_id')::uuid end,
      v_name, v_variant_name, v_sku, v_unit_price, v_qty, v_unit_price * v_qty, v_image
    );
    v_subtotal := v_subtotal + (v_unit_price * v_qty);
  end loop;

  if p_voucher is not null and coalesce(p_voucher->>'code','') <> '' then
    v_voucher_code := upper(trim(p_voucher->>'code'));
    select * into v_promo from public.promotions
      where upper(code) = v_voucher_code and is_active = true
        and (starts_at is null or starts_at <= now())
        and (ends_at is null or ends_at >= now())
      for update;
    if not found then
      raise exception 'Kode voucher tidak valid atau sudah berakhir.';
    end if;
    if v_promo.min_purchase is not null and v_subtotal < v_promo.min_purchase then
      raise exception 'Minimal belanja voucher belum terpenuhi.';
    end if;
    if v_promo.max_uses is not null and v_promo.used_count >= v_promo.max_uses then
      raise exception 'Kuota voucher sudah habis.';
    end if;
    if v_promo.type = 'percentage' and v_promo.discount_percent is not null then
      v_discount := round(v_subtotal * (v_promo.discount_percent / 100.0), 2);
    elsif v_promo.type = 'fixed' and v_promo.discount_amount is not null then
      v_discount := v_promo.discount_amount;
    end if;
    if v_discount > v_subtotal then v_discount := v_subtotal; end if;
    update public.promotions set used_count = used_count + 1 where id = v_promo.id;
    insert into public.promotion_usages (promotion_id, user_id, order_id) values (v_promo.id, v_user_id, v_order_id);
  end if;

  v_total := greatest(0, v_subtotal - v_discount + v_shipping_cost);
  update public.orders
    set subtotal = v_subtotal, discount_amount = v_discount, total = v_total, voucher_code = v_voucher_code
    where id = v_order_id;

  select bank_name, bank_account_number, bank_account_name into v_bank from public.store_settings limit 1;
  insert into public.payments (order_id, method, bank_name, account_number, account_name, amount, status)
    values (v_order_id, 'bank_transfer', v_bank.bank_name, v_bank.bank_account_number, v_bank.bank_account_name, v_total, 'unpaid');

  insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
    values (v_order_id, null, 'awaiting_payment', 'Pesanan dibuat.', v_user_id);

  -- Clean up selected items from persistent DB cart if present (skip for Direct Checkout)
  if coalesce(p_clear_cart, true) then
    select id into v_cart_id from public.carts where user_id = v_user_id;
    if v_cart_id is not null then
      delete from public.cart_items where cart_id = v_cart_id and is_selected = true;
    end if;
  end if;

  return jsonb_build_object('id', v_order_id, 'order_number', v_order_number, 'total', v_total, 'status', 'awaiting_payment');
end;
$$;

-- Owner submits payment proof safely (prevents client-side status spoofing)
create or replace function public.submit_payment_proof(
  p_order_id uuid,
  p_proof_url text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_order record;
begin
  if v_user_id is null then raise exception 'Unauthorized'; end if;
  if coalesce(trim(p_proof_url), '') = '' then raise exception 'Path bukti pembayaran tidak valid.'; end if;
  if p_proof_url not like (v_user_id::text || '/%') then
    raise exception 'Akses path bukti pembayaran tidak sah.';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found or v_order.user_id <> v_user_id then
    raise exception 'Pesanan tidak ditemukan.';
  end if;
  if v_order.status not in ('awaiting_payment') then
    raise exception 'Status pesanan tidak dapat menerima bukti pembayaran baru.';
  end if;

  update public.payments
  set proof_url = p_proof_url,
      status = 'pending_verification',
      paid_at = now(),
      rejection_reason = null,
      updated_at = now()
  where order_id = p_order_id;

  update public.orders
  set status = 'awaiting_verification',
      payment_status = 'pending_verification',
      updated_at = now()
  where id = p_order_id;

  insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
  values (p_order_id, v_order.status, 'awaiting_verification', 'Bukti pembayaran diunggah pelanggan.', v_user_id);

  return jsonb_build_object('ok', true, 'order_id', p_order_id, 'status', 'awaiting_verification');
end;
$$;

-- Admin update order status
create or replace function public.admin_update_order_status(
  p_order_id uuid,
  p_status text default null,
  p_payment_status text default null,
  p_note text default null,
  p_tracking_number text default null,
  p_courier text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_order record;
begin
  if not public.is_admin() then raise exception 'Forbidden'; end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Pesanan tidak ditemukan.'; end if;

  if p_status is not null then
    update public.orders set status = p_status, updated_at = now() where id = p_order_id;
  end if;
  if p_payment_status is not null then
    update public.orders set payment_status = p_payment_status, updated_at = now() where id = p_order_id;
    update public.payments set status = p_payment_status, updated_at = now(),
      verified_at = case when p_payment_status = 'paid' then now() else verified_at end,
      verified_by = case when p_payment_status = 'paid' then auth.uid() else verified_by end
      where order_id = p_order_id;
  end if;
  if p_tracking_number is not null or p_courier is not null or p_status = 'shipped' or p_status = 'completed' then
    insert into public.shipments (order_id, courier, tracking_number, shipping_status, shipped_at, delivered_at)
    values (
      p_order_id, p_courier, p_tracking_number,
      case when p_status='completed' then 'delivered' when p_status='shipped' then 'shipped' else 'pending' end,
      case when p_status='shipped' then now() else null end,
      case when p_status='completed' then now() else null end
    )
    on conflict (order_id) do update set
      courier = coalesce(nullif(excluded.courier, ''), public.shipments.courier),
      tracking_number = coalesce(nullif(excluded.tracking_number, ''), public.shipments.tracking_number),
      shipping_status = case when p_status='completed' then 'delivered' when p_status='shipped' then 'shipped' else public.shipments.shipping_status end,
      shipped_at = case when p_status='shipped' and public.shipments.shipped_at is null then now() else public.shipments.shipped_at end,
      delivered_at = case when p_status='completed' then now() else public.shipments.delivered_at end,
      updated_at = now();
  end if;

  insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
  values (p_order_id, v_order.status, coalesce(p_status, v_order.status), coalesce(nullif(trim(p_note),''),'Status diperbarui admin.'), auth.uid());

  insert into public.admin_audit_logs (admin_id, action, target_table, target_id, metadata)
  values (auth.uid(), 'update_order_status', 'orders', p_order_id::text, jsonb_build_object('from', v_order.status, 'to', coalesce(p_status, v_order.status), 'tracking_number', p_tracking_number, 'courier', p_courier));

  return jsonb_build_object('ok', true);
end;
$$;

-- Admin verify payment
create or replace function public.admin_verify_payment(
  p_payment_id uuid,
  p_status text,
  p_note text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_payment record; v_order record;
begin
  if not public.is_admin() then raise exception 'Forbidden'; end if;
  if p_status not in ('paid','rejected') then raise exception 'Status tidak valid.'; end if;
  select * into v_payment from public.payments where id = p_payment_id for update;
  if not found then raise exception 'Pembayaran tidak ditemukan.'; end if;
  select * into v_order from public.orders where id = v_payment.order_id for update;

  update public.payments
  set status = p_status,
      verified_at = now(),
      verified_by = auth.uid(),
      rejection_reason = case when p_status='rejected' then coalesce(nullif(trim(p_note),''),'Bukti pembayaran ditolak.') else null end,
      updated_at = now()
  where id = p_payment_id;

  if p_status = 'paid' then
    update public.orders set status = 'confirmed', payment_status = 'paid', updated_at = now() where id = v_order.id;
    insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
    values (v_order.id, v_order.status, 'confirmed', coalesce(nullif(trim(p_note),''),'Pembayaran diverifikasi admin.'), auth.uid());
  else
    update public.orders set status = 'awaiting_payment', payment_status = 'rejected', updated_at = now() where id = v_order.id;
    insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
    values (v_order.id, v_order.status, 'awaiting_payment', coalesce(nullif(trim(p_note),''),'Bukti pembayaran ditolak.'), auth.uid());
  end if;

  insert into public.admin_audit_logs (admin_id, action, target_table, target_id, metadata)
  values (auth.uid(), 'verify_payment', 'payments', p_payment_id::text, jsonb_build_object('order_id', v_order.id, 'status', p_status, 'note', p_note));

  return jsonb_build_object('ok', true);
end;
$$;

-- Admin overview statistics (real counts from DB)
create or replace function public.get_admin_dashboard_stats()
returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Forbidden'; end if;
  return jsonb_build_object(
    'total_orders', (select count(*) from public.orders),
    'pending_payments', (select count(*) from public.payments where status = 'pending_verification'),
    'processing_orders', (select count(*) from public.orders where status in ('confirmed','processing')),
    'verified_revenue', coalesce((select sum(total) from public.orders where payment_status = 'paid'), 0),
    'total_products', (select count(*) from public.products),
    'total_categories', (select count(*) from public.categories),
    'total_users', (select count(*) from public.profiles where role = 'user')
  );
end;
$$;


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


-- 0006_admin_bootstrap.sql
-- MANUAL ADMIN BOOTSTRAP (run in Supabase SQL Editor after the admin user registers/logs in once)
-- Replace the username below with your admin username.
-- This keeps role escalation out of public registration flow.

-- Example:
-- update public.profiles set role = 'admin', updated_at = now() where username = 'adminhb';

-- To verify:
-- select id, username, role from public.profiles where username = 'adminhb';

