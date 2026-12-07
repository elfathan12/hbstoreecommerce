# Database Schema HBSTORE (Rencana Awal)

## Konvensi Umum
- PostgreSQL (Supabase), migration SQL versioned di `supabase/migrations/`.
- PK: `uuid` default `gen_random_uuid()` (kecuali butuh lain).
- Timestamp: `created_at timestamptz default now()`, `updated_at timestamptz default now()`.
- Money: `numeric(12,2)`.
- Soft/active flag: `is_active boolean default true` bila relevan.
- Semua tabel data privat dilindungi RLS.

## Tabel

### 1. profiles
- `id uuid pk references auth.users(id) on delete cascade`
- `username text unique not null`
- `full_name text`
- `phone text`
- `avatar_url text`
- `role text not null default 'user' check (role in ('user','admin'))`
- `is_active boolean default true`
- `created_at, updated_at`
- Index: unique(username), role.

### 2. categories
- `id uuid pk`, `name text not null`, `slug text unique not null`, `description text`
- `image_url text`, `sort_order int default 0`, `is_active boolean default true`
- `created_at, updated_at`

### 3. products
- `id uuid pk`, `category_id uuid fk categories`
- `name text not null`, `slug text unique not null`
- `short_description text`, `description text`
- `base_price numeric(12,2) not null`, `sale_price numeric(12,2)` (nullable, < base_price)
- `sku text unique`, `stock int not null default 0`
- `is_active boolean default true`, `is_featured boolean default false`, `is_new boolean default false`
- `warranty_info text`, `specifications jsonb default '{}'::jsonb`
- `main_image_url text`
- `created_at, updated_at`
- Index: category_id, is_active, is_featured, slug.

### 4. product_images
- `id uuid pk`, `product_id uuid fk products on delete cascade`
- `image_url text not null`, `sort_order int default 0`, `alt_text text`
- `created_at`

### 5. product_variants
- `id uuid pk`, `product_id uuid fk products on delete cascade`
- `variant_name text` (mis. "256GB / Space Black")
- `color text`, `storage_capacity text`, `ram text`, `chip text`, `screen_size text`, `connectivity text`, `other_config text`
- `sku text unique`, `price numeric(12,2) not null`, `sale_price numeric(12,2)`
- `stock int not null default 0`, `is_active boolean default true`
- `created_at, updated_at`
- Index: product_id.

### 6. addresses
- `id uuid pk`, `user_id uuid fk profiles(id)`
- `label text`, `recipient_name text`, `phone text`
- `address_line text`, `city text`, `province text`, `postal_code text`
- `is_default boolean default false`, `created_at, updated_at`

### 7. carts
- `id uuid pk`, `user_id uuid unique fk profiles(id)`, `created_at, updated_at`

### 8. cart_items
- `id uuid pk`, `cart_id uuid fk carts on delete cascade`
- `product_id uuid fk products`, `variant_id uuid fk product_variants nullable`
- `quantity int not null check (quantity > 0)`, `is_selected boolean default true`
- `created_at, updated_at`
- Unique: (cart_id, product_id, variant_id).

### 9. orders
- `id uuid pk`, `order_number text unique not null`, `user_id uuid fk profiles`
- `status text not null` (menunggu_pembayaran, menunggu_verifikasi, pembayaran_dikonfirmasi, diproses, dikirim, selesai, dibatalkan)
- `payment_status text not null` (unpaid, pending_verification, paid, rejected, refunded/cancelled as needed)
- `subtotal numeric(12,2) not null`, `shipping_cost numeric(12,2) not null default 0`
- `discount_amount numeric(12,2) not null default 0`, `total numeric(12,2) not null`
- `voucher_code text`, `shipping_method text`, `shipping_courier text`
- `shipping_address_snapshot jsonb not null` (snapshot)
- `notes text`, `cancel_reason text`
- `created_at, updated_at`
- Index: user_id, status, created_at.

### 10. order_items
- `id uuid pk`, `order_id uuid fk orders on delete cascade`
- `product_id uuid`, `variant_id uuid nullable`
- `product_name text not null`, `variant_name text`
- `sku text`, `unit_price numeric(12,2) not null`, `quantity int not null`
- `line_total numeric(12,2) not null`
- `image_url text` (snapshot)
- `created_at`

### 11. payments
- `id uuid pk`, `order_id uuid fk orders unique`
- `method text not null default 'bank_transfer'`
- `bank_name text`, `account_number text`, `account_name text`
- `amount numeric(12,2) not null`, `status text not null`
- `proof_url text` (storage path privat), `paid_at timestamptz`, `verified_at timestamptz`
- `verified_by uuid fk profiles`, `rejection_reason text`
- `created_at, updated_at`

### 12. shipments
- `id uuid pk`, `order_id uuid fk orders unique`
- `courier text`, `tracking_number text`, `shipping_status text`
- `shipped_at timestamptz`, `delivered_at timestamptz`
- `created_at, updated_at`

### 13. order_status_history
- `id uuid pk`, `order_id uuid fk orders on delete cascade`
- `from_status text`, `to_status text not null`
- `note text`, `changed_by uuid fk profiles`, `created_at`

### 14. wishlists
- `id uuid pk`, `user_id uuid fk profiles on delete cascade`
- `product_id uuid fk products on delete cascade`, `created_at`
- Unique: (user_id, product_id).

### 15. promotions
- `id uuid pk`, `name text`, `code text unique` (nullable for banner-only promo)
- `type text` (percentage/fixed/banner)
- `discount_percent numeric(5,2)`, `discount_amount numeric(12,2)`
- `min_purchase numeric(12,2) default 0`, `max_uses int`, `used_count int default 0`
- `starts_at timestamptz`, `ends_at timestamptz`, `is_active boolean default true`
- `applies_to text` (all/category/product), `target_ids uuid[]`/junction table
- `banner_image_url text`, `created_at, updated_at`

### 16. promotion_usages
- `id uuid pk`, `promotion_id uuid fk promotions`, `user_id uuid fk profiles`, `order_id uuid fk orders`
- `used_at timestamptz default now()`

### 17. contact_messages
- `id uuid pk`, `name text`, `contact_info text` (username/email/phone opsional)
- `subject text`, `message text not null`, `status text default 'new'`
- `created_at`

### 18. store_settings
- `id uuid pk` (single row / key-value)
- `store_name text`, `store_description text`, `logo_url text`
- `whatsapp text`, `email text`, `address text`
- `bank_name text`, `bank_account_number text`, `bank_account_name text`
- `payment_instructions text`, `shipping_info text`
- `footer_text text`, `social_links jsonb default '{}'::jsonb`
- `hero_banners jsonb default '[]'::jsonb`
- `created_at, updated_at`

### Tabel Pendukung (direncanakan)
- `shipping_methods` (id, name, courier, base_cost, eta, is_active) - agar ongkir dari config admin, bukan hardcode.
- `admin_audit_logs` (opsional tapi disarankan) untuk aksi sensitif.
- `username_identities` (private, non-public) jika diperlukan untuk mapping username->auth identity secara aman; **tidak diekspos ke publik**.

## RLS (ringkasan)
- `profiles`: select/update self; admin select/update terbatas; no role self-escalation.
- `categories/products/product_images/product_variants`: public read active; admin CRUD.
- `addresses/carts/cart_items/wishlists`: owner only.
- `orders/order_items/payments/shipments/order_status_history`: owner read; admin manage; insert order via trusted function.
- `contact_messages`: insert publik (validasi), read/manage admin.
- `store_settings/shipping_methods/promotions`: public read active fields seperlunya; admin write.
- `storage`: product-images/banners public read, admin write; payment-proofs private owner insert/read own + admin read; avatars owner.

## Catatan Konsistensi
- `order_items` menyimpan snapshot harga/nama/varian/gambar.
- Perhitungan total & pengurangan stok dilakukan atomik via SQL function/RPC.
- Status pembayaran/order hanya berubah oleh fungsi tervalidasi/admin.