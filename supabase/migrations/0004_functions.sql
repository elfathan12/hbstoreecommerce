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
