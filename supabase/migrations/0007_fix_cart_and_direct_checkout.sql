-- 0007_fix_cart_and_direct_checkout.sql
-- Perbaikan duplikasi cart_items (termasuk variant_id NULL), policy RLS eksplisit (SELECT/INSERT/UPDATE/DELETE),
-- dan parameter p_clear_cart pada create_order_checkout agar mode Direct Checkout ("Beli Sekarang") tidak menghapus isi keranjang.

-- 1. Bersihkan kemungkinan baris duplikat pada cart_items sebelum menambah unique index parsial
with ranked as (
  select
    id,
    row_number() over (
      partition by cart_id, product_id, coalesce(variant_id, '00000000-0000-0000-0000-000000000000'::uuid)
      order by updated_at desc, created_at desc, id desc
    ) as rn
  from public.cart_items
)
delete from public.cart_items
where id in (select id from ranked where rn > 1);

create unique index if not exists cart_items_unique_base_idx
  on public.cart_items (cart_id, product_id)
  where variant_id is null;

create unique index if not exists cart_items_unique_variant_idx
  on public.cart_items (cart_id, product_id, variant_id)
  where variant_id is not null;

-- 2. Pastikan RLS aktif dan pisahkan policy SELECT, INSERT, UPDATE, DELETE secara eksplisit
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;

drop policy if exists "carts owner" on public.carts;
drop policy if exists "carts select owner" on public.carts;
drop policy if exists "carts insert owner" on public.carts;
drop policy if exists "carts update owner" on public.carts;
drop policy if exists "carts delete owner" on public.carts;

create policy "carts select owner" on public.carts
  for select using (auth.uid() = user_id or public.is_admin());
create policy "carts insert owner" on public.carts
  for insert with check (auth.uid() = user_id or public.is_admin());
create policy "carts update owner" on public.carts
  for update using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());
create policy "carts delete owner" on public.carts
  for delete using (auth.uid() = user_id or public.is_admin());

drop policy if exists "cart_items owner" on public.cart_items;
drop policy if exists "cart_items select owner" on public.cart_items;
drop policy if exists "cart_items insert owner" on public.cart_items;
drop policy if exists "cart_items update owner" on public.cart_items;
drop policy if exists "cart_items delete owner" on public.cart_items;

create policy "cart_items select owner" on public.cart_items
  for select using (
    exists (select 1 from public.carts c where c.id = cart_id and (c.user_id = auth.uid() or public.is_admin()))
  );
create policy "cart_items insert owner" on public.cart_items
  for insert with check (
    exists (select 1 from public.carts c where c.id = cart_id and (c.user_id = auth.uid() or public.is_admin()))
  );
create policy "cart_items update owner" on public.cart_items
  for update using (
    exists (select 1 from public.carts c where c.id = cart_id and (c.user_id = auth.uid() or public.is_admin()))
  )
  with check (
    exists (select 1 from public.carts c where c.id = cart_id and (c.user_id = auth.uid() or public.is_admin()))
  );
create policy "cart_items delete owner" on public.cart_items
  for delete using (
    exists (select 1 from public.carts c where c.id = cart_id and (c.user_id = auth.uid() or public.is_admin()))
  );

-- 3. Perbarui RPC create_order_checkout agar mendukung p_clear_cart (false saat Direct Checkout)
drop function if exists public.create_order_checkout(jsonb, jsonb, jsonb, text);
drop function if exists public.create_order_checkout(jsonb, jsonb, jsonb, text, boolean);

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

  -- Hanya bersihkan item keranjang terpilih untuk checkout normal (bukan Direct Checkout)
  if coalesce(p_clear_cart, true) then
    select id into v_cart_id from public.carts where user_id = v_user_id;
    if v_cart_id is not null then
      delete from public.cart_items where cart_id = v_cart_id and is_selected = true;
    end if;
  end if;

  return jsonb_build_object('id', v_order_id, 'order_number', v_order_number, 'total', v_total, 'status', 'awaiting_payment');
end;
$$;
