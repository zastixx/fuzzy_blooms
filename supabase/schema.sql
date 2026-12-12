-- ============================================================================
-- Fuzzy Blooms · Supabase schema, RLS and order placement
-- ============================================================================
-- Run this file once in the Supabase SQL editor (or with `supabase db push`).
-- It is written to be safe to re-run: tables use IF NOT EXISTS, seeds use
-- ON CONFLICT DO NOTHING and every policy is dropped before it is recreated.
--
-- Security model:
--   * The browser only ever receives the public anon key.
--   * Row Level Security is enabled on every table.
--   * Anonymous visitors can read only published products (active, priced and
--     carrying at least one image) plus storefront content.
--   * Only authenticated users whose `profiles.role = 'admin'` can write.
--   * Orders are created exclusively through the SECURITY DEFINER function
--     `place_order`, which re-reads prices and stock from the database. The
--     client cannot choose prices, totals or payment status.
--   * No policy lets anonymous visitors read orders or enquiries.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Profiles · one row per Supabase Auth user, role gates the admin panel
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  role text not null default 'customer' check (role in ('admin', 'customer')),
  display_name text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role, display_name)
  values (
    new.id,
    coalesce(new.email, ''),
    'customer',
    nullif(new.raw_user_meta_data ->> 'display_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- Catalogue
-- ----------------------------------------------------------------------------

create table if not exists public.categories (
  id text primary key,
  slug text not null unique,
  title text not null,
  description text not null default '',
  banner_image_url text,
  featured boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  name text not null,
  slug text not null unique,
  description text not null default '',
  category_id text not null references public.categories (id) on delete restrict,
  price numeric(12, 2),
  compare_at_price numeric(12, 2),
  sku text not null default '',
  active boolean not null default false,
  featured boolean not null default false,
  bestseller boolean not null default false,
  seo_title text not null default '',
  seo_description text not null default '',
  instagram_source_url text,
  customization_enabled boolean not null default false,
  customization_label text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_price_check check (price is null or price >= 0),
  constraint products_active_price_check check (not active or (price is not null and price > 0))
);

create table if not exists public.product_images (
  id text primary key,
  product_id text not null references public.products (id) on delete cascade,
  url text not null,
  alt_text text not null default '',
  display_order integer not null default 0
);

create table if not exists public.product_variants (
  id text primary key,
  product_id text not null references public.products (id) on delete cascade,
  name text not null default '',
  value text not null default '',
  price_delta numeric(12, 2) not null default 0,
  stock integer check (stock is null or stock >= 0),
  sku text not null default ''
);

create table if not exists public.inventory (
  product_id text primary key references public.products (id) on delete cascade,
  quantity integer not null default 0 check (quantity >= 0),
  low_stock_threshold integer not null default 3 check (low_stock_threshold >= 0),
  updated_at timestamptz not null default now()
);

create index if not exists products_active_idx on public.products (active);
create index if not exists products_category_idx on public.products (category_id);
create index if not exists product_images_product_idx on public.product_images (product_id);
create index if not exists product_variants_product_idx on public.product_variants (product_id);

-- ----------------------------------------------------------------------------
-- Orders
-- ----------------------------------------------------------------------------

create sequence if not exists public.order_number_seq start with 1001;

create table if not exists public.orders (
  id text primary key default ('order_' || replace(gen_random_uuid()::text, '-', '')),
  order_number text not null unique,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  shipping_address jsonb not null,
  subtotal numeric(12, 2) not null default 0,
  shipping_fee numeric(12, 2) not null default 0,
  total numeric(12, 2) not null default 0,
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  order_status text not null default 'pending'
    check (order_status in ('pending', 'confirmed', 'processing', 'packed', 'shipped', 'delivered', 'cancelled')),
  payment_provider text not null default 'none',
  payment_reference text,
  tracking_number text,
  notes text,
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id text primary key default ('item_' || replace(gen_random_uuid()::text, '-', '')),
  order_id text not null references public.orders (id) on delete cascade,
  product_id text references public.products (id) on delete set null,
  product_name text not null,
  product_slug text not null,
  image_url text,
  variant_label text,
  customization text,
  unit_price numeric(12, 2) not null default 0,
  quantity integer not null default 1 check (quantity > 0),
  line_total numeric(12, 2) not null default 0
);

create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_product_idx on public.order_items (product_id);

-- ----------------------------------------------------------------------------
-- Content, media, settings, enquiries
-- ----------------------------------------------------------------------------

create table if not exists public.store_settings (
  id text primary key default 'default',
  store_name text not null default 'Fuzzy Blooms',
  logo_url text,
  contact_email text,
  whatsapp_number text,
  instagram_url text,
  shipping_fee numeric(12, 2) check (shipping_fee is null or shipping_fee >= 0),
  free_shipping_threshold numeric(12, 2) check (free_shipping_threshold is null or free_shipping_threshold >= 0),
  shipping_message text not null default '',
  currency text not null default 'INR' check (currency in ('INR')),
  payment_provider text not null default 'none' check (payment_provider in ('none', 'razorpay', 'stripe')),
  payment_note text not null default '',
  return_policy text not null default '',
  cancellation_policy text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.homepage_sections (
  key text primary key,
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.media_assets (
  id text primary key,
  url text not null,
  alt_text text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.enquiries (
  id text primary key default ('enq_' || replace(gen_random_uuid()::text, '-', '')),
  name text not null,
  email text not null,
  phone text not null,
  type text not null check (type in ('custom-order', 'contact')),
  message text not null,
  product_interest text,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists enquiries_created_idx on public.enquiries (created_at desc);

-- ----------------------------------------------------------------------------
-- place_order · the only way an anonymous visitor can create an order
-- ----------------------------------------------------------------------------

create or replace function public.place_order(
  p_items jsonb,
  p_customer jsonb,
  p_address jsonb,
  p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings public.store_settings%rowtype;
  v_item jsonb;
  v_product public.products%rowtype;
  v_variant public.product_variants%rowtype;
  v_variant_id text;
  v_variant_label text;
  v_qty integer;
  v_unit_price numeric(12, 2);
  v_stock integer;
  v_image_url text;
  v_subtotal numeric(12, 2) := 0;
  v_shipping numeric(12, 2) := 0;
  v_shipping_pending boolean := false;
  v_order_id text := 'order_' || replace(gen_random_uuid()::text, '-', '');
  v_order_number text;
  v_line_items jsonb := '[]'::jsonb;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty.';
  end if;

  if jsonb_array_length(p_items) > 50 then
    raise exception 'This order has too many lines. Please contact the studio.';
  end if;

  if coalesce(nullif(trim(p_customer ->> 'name'), ''), '') = '' then
    raise exception 'Please add your name.';
  end if;

  if coalesce(nullif(trim(p_customer ->> 'email'), ''), '') = ''
     or position('@' in coalesce(p_customer ->> 'email', '')) = 0 then
    raise exception 'Please add a valid email.';
  end if;

  if coalesce(nullif(trim(p_customer ->> 'phone'), ''), '') = '' then
    raise exception 'Please add a phone number.';
  end if;

  if p_address is null or jsonb_typeof(p_address) <> 'object' then
    raise exception 'Please add a shipping address.';
  end if;

  if coalesce(nullif(trim(p_address ->> 'line1'), ''), '') = ''
     or coalesce(nullif(trim(p_address ->> 'city'), ''), '') = ''
     or coalesce(nullif(trim(p_address ->> 'state'), ''), '') = ''
     or coalesce(nullif(trim(p_address ->> 'pincode'), ''), '') = '' then
    raise exception 'Please add a complete shipping address.';
  end if;

  select * into v_settings from public.store_settings where id = 'default';
  if not found then
    raise exception 'Store settings are missing.';
  end if;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_qty := coalesce((v_item ->> 'quantity')::integer, 0);
    if v_qty <= 0 or v_qty > 100 then
      raise exception 'Please choose a valid quantity.';
    end if;

    select * into v_product
    from public.products
    where id = v_item ->> 'product_id'
    for update;

    if not found then
      raise exception 'One of the items is no longer available.';
    end if;

    if not v_product.active then
      raise exception '% is not currently available.', v_product.name;
    end if;

    if v_product.price is null then
      raise exception '% does not have a confirmed price.', v_product.name;
    end if;

    v_unit_price := v_product.price;
    v_variant_id := nullif(trim(v_item ->> 'variant_id'), '');
    v_variant_label := null;

    if v_variant_id is not null then
      select * into v_variant
      from public.product_variants
      where id = v_variant_id
        and product_id = v_product.id
      for update;

      if not found then
        raise exception 'A selected option for % is no longer available.', v_product.name;
      end if;

      v_unit_price := v_unit_price + coalesce(v_variant.price_delta, 0);
      v_variant_label := nullif(trim(v_variant.name || ': ' || v_variant.value), '');
    end if;

    if v_variant_id is not null and v_variant.stock is not null then
      v_stock := v_variant.stock;
    else
      insert into public.inventory (product_id)
      values (v_product.id)
      on conflict (product_id) do nothing;

      select quantity into v_stock
      from public.inventory
      where product_id = v_product.id
      for update;

      v_stock := coalesce(v_stock, 0);
    end if;

    if v_qty > v_stock then
      raise exception 'Only % of % available.', v_stock, v_product.name;
    end if;

    if v_variant_id is not null and v_variant.stock is not null then
      update public.product_variants
      set stock = stock - v_qty
      where id = v_variant.id;
    else
      update public.inventory
      set quantity = quantity - v_qty,
          updated_at = now()
      where product_id = v_product.id;
    end if;

    select url into v_image_url
    from public.product_images
    where product_id = v_product.id
    order by display_order asc
    limit 1;

    v_subtotal := v_subtotal + (v_unit_price * v_qty);

    v_line_items := v_line_items || jsonb_build_array(
      jsonb_build_object(
        'id', 'item_' || replace(gen_random_uuid()::text, '-', ''),
        'order_id', v_order_id,
        'product_id', v_product.id,
        'product_name', v_product.name,
        'product_slug', v_product.slug,
        'image_url', v_image_url,
        'variant_label', v_variant_label,
        'customization', nullif(trim(coalesce(v_item ->> 'customization', '')), ''),
        'unit_price', v_unit_price,
        'quantity', v_qty,
        'line_total', v_unit_price * v_qty
      )
    );
  end loop;

  if v_settings.free_shipping_threshold is not null
     and v_settings.free_shipping_threshold > 0
     and v_subtotal >= v_settings.free_shipping_threshold then
    v_shipping := 0;
  elsif v_settings.shipping_fee is null then
    v_shipping := 0;
    v_shipping_pending := true;
  else
    v_shipping := v_settings.shipping_fee;
  end if;

  v_order_number := 'FB-' || to_char(now(), 'YYYYMMDD') || '-' ||
    lpad(nextval('public.order_number_seq')::text, 4, '0');

  insert into public.orders (
    id, order_number, customer_name, customer_email, customer_phone,
    shipping_address, subtotal, shipping_fee, total,
    payment_status, order_status, payment_provider, notes
  ) values (
    v_order_id,
    v_order_number,
    trim(p_customer ->> 'name'),
    lower(trim(p_customer ->> 'email')),
    trim(p_customer ->> 'phone'),
    p_address,
    v_subtotal,
    v_shipping,
    v_subtotal + v_shipping,
    'pending',
    'pending',
    v_settings.payment_provider,
    nullif(trim(coalesce(p_notes, '')), '')
  );

  insert into public.order_items (
    id, order_id, product_id, product_name, product_slug, image_url,
    variant_label, customization, unit_price, quantity, line_total
  )
  select
    id, order_id, product_id, product_name, product_slug, image_url,
    variant_label, customization, unit_price, quantity, line_total
  from jsonb_populate_recordset(null::public.order_items, v_line_items);

  return jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'shipping_fee', v_shipping,
    'total', v_subtotal + v_shipping,
    'payment_status', 'pending',
    'order_status', 'pending',
    'payment_provider', v_settings.payment_provider,
    'shipping_pending', v_shipping_pending
  );
end;
$$;

revoke execute on function public.place_order(jsonb, jsonb, jsonb, text) from public;
grant execute on function public.place_order(jsonb, jsonb, jsonb, text) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- Helpers (defined after tables because LANGUAGE sql validates referenced tables)
-- ----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

create or replace function public.product_is_public(p_product_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.products p
    where p.id = p_product_id
      and p.active
      and p.price is not null
      and exists (
        select 1 from public.product_images i where i.product_id = p.id
      )
  );
$$;

revoke execute on function public.is_admin() from public;
revoke execute on function public.product_is_public(text) from public;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.product_is_public(text) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.inventory enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.store_settings enable row level security;
alter table public.homepage_sections enable row level security;
alter table public.media_assets enable row level security;
alter table public.enquiries enable row level security;

-- profiles -------------------------------------------------------------------

drop policy if exists "profiles read own or admin" on public.profiles;
create policy "profiles read own or admin"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or public.is_admin());

drop policy if exists "profiles admin write" on public.profiles;
drop policy if exists "profiles admin insert" on public.profiles;
create policy "profiles admin insert"
  on public.profiles for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "profiles admin update" on public.profiles;
create policy "profiles admin update"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "profiles admin delete" on public.profiles;
create policy "profiles admin delete"
  on public.profiles for delete
  to authenticated
  using (public.is_admin());

-- categories -----------------------------------------------------------------

drop policy if exists "categories public read" on public.categories;
create policy "categories public read"
  on public.categories for select
  to anon, authenticated
  using (true);

drop policy if exists "categories admin write" on public.categories;
drop policy if exists "categories admin insert" on public.categories;
create policy "categories admin insert"
  on public.categories for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "categories admin update" on public.categories;
create policy "categories admin update"
  on public.categories for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "categories admin delete" on public.categories;
create policy "categories admin delete"
  on public.categories for delete
  to authenticated
  using (public.is_admin());

-- products -------------------------------------------------------------------

drop policy if exists "products public read published" on public.products;
create policy "products public read published"
  on public.products for select
  to anon
  using (public.product_is_public(id));

drop policy if exists "products authenticated read" on public.products;
create policy "products authenticated read"
  on public.products for select
  to authenticated
  using (public.product_is_public(id) or public.is_admin());

drop policy if exists "products admin write" on public.products;
drop policy if exists "products admin insert" on public.products;
create policy "products admin insert"
  on public.products for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "products admin update" on public.products;
create policy "products admin update"
  on public.products for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "products admin delete" on public.products;
create policy "products admin delete"
  on public.products for delete
  to authenticated
  using (public.is_admin());

drop policy if exists "product images public read published" on public.product_images;
create policy "product images public read published"
  on public.product_images for select
  to anon
  using (public.product_is_public(product_id));

drop policy if exists "product images authenticated read" on public.product_images;
create policy "product images authenticated read"
  on public.product_images for select
  to authenticated
  using (public.product_is_public(product_id) or public.is_admin());

drop policy if exists "product images admin write" on public.product_images;
drop policy if exists "product images admin insert" on public.product_images;
create policy "product images admin insert"
  on public.product_images for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "product images admin update" on public.product_images;
create policy "product images admin update"
  on public.product_images for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "product images admin delete" on public.product_images;
create policy "product images admin delete"
  on public.product_images for delete
  to authenticated
  using (public.is_admin());

drop policy if exists "product variants public read published" on public.product_variants;
create policy "product variants public read published"
  on public.product_variants for select
  to anon
  using (public.product_is_public(product_id));

drop policy if exists "product variants authenticated read" on public.product_variants;
create policy "product variants authenticated read"
  on public.product_variants for select
  to authenticated
  using (public.product_is_public(product_id) or public.is_admin());

drop policy if exists "product variants admin write" on public.product_variants;
drop policy if exists "product variants admin insert" on public.product_variants;
create policy "product variants admin insert"
  on public.product_variants for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "product variants admin update" on public.product_variants;
create policy "product variants admin update"
  on public.product_variants for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "product variants admin delete" on public.product_variants;
create policy "product variants admin delete"
  on public.product_variants for delete
  to authenticated
  using (public.is_admin());

drop policy if exists "inventory public read published" on public.inventory;
create policy "inventory public read published"
  on public.inventory for select
  to anon
  using (public.product_is_public(product_id));

drop policy if exists "inventory authenticated read" on public.inventory;
create policy "inventory authenticated read"
  on public.inventory for select
  to authenticated
  using (public.product_is_public(product_id) or public.is_admin());

drop policy if exists "inventory admin write" on public.inventory;
drop policy if exists "inventory admin insert" on public.inventory;
create policy "inventory admin insert"
  on public.inventory for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "inventory admin update" on public.inventory;
create policy "inventory admin update"
  on public.inventory for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "inventory admin delete" on public.inventory;
create policy "inventory admin delete"
  on public.inventory for delete
  to authenticated
  using (public.is_admin());

-- orders ---------------------------------------------------------------------

drop policy if exists "orders admin read" on public.orders;
create policy "orders admin read"
  on public.orders for select
  to authenticated
  using (public.is_admin());

drop policy if exists "orders admin update" on public.orders;
create policy "orders admin update"
  on public.orders for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "order items admin read" on public.order_items;
create policy "order items admin read"
  on public.order_items for select
  to authenticated
  using (public.is_admin());

-- store settings -------------------------------------------------------------

drop policy if exists "settings public read" on public.store_settings;
create policy "settings public read"
  on public.store_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "settings admin write" on public.store_settings;
drop policy if exists "settings admin insert" on public.store_settings;
create policy "settings admin insert"
  on public.store_settings for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "settings admin update" on public.store_settings;
create policy "settings admin update"
  on public.store_settings for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "settings admin delete" on public.store_settings;
create policy "settings admin delete"
  on public.store_settings for delete
  to authenticated
  using (public.is_admin());

-- homepage -------------------------------------------------------------------

drop policy if exists "homepage public read" on public.homepage_sections;
create policy "homepage public read"
  on public.homepage_sections for select
  to anon, authenticated
  using (true);

drop policy if exists "homepage admin write" on public.homepage_sections;
drop policy if exists "homepage admin insert" on public.homepage_sections;
create policy "homepage admin insert"
  on public.homepage_sections for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "homepage admin update" on public.homepage_sections;
create policy "homepage admin update"
  on public.homepage_sections for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "homepage admin delete" on public.homepage_sections;
create policy "homepage admin delete"
  on public.homepage_sections for delete
  to authenticated
  using (public.is_admin());

-- media ----------------------------------------------------------------------

drop policy if exists "media admin read" on public.media_assets;
create policy "media admin read"
  on public.media_assets for select
  to authenticated
  using (public.is_admin());

drop policy if exists "media admin write" on public.media_assets;
drop policy if exists "media admin insert" on public.media_assets;
create policy "media admin insert"
  on public.media_assets for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "media admin update" on public.media_assets;
create policy "media admin update"
  on public.media_assets for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "media admin delete" on public.media_assets;
create policy "media admin delete"
  on public.media_assets for delete
  to authenticated
  using (public.is_admin());

-- enquiries ------------------------------------------------------------------

drop policy if exists "enquiries public create" on public.enquiries;
create policy "enquiries public create"
  on public.enquiries for insert
  to anon, authenticated
  with check (
    length(trim(name)) between 2 and 120
    and position('@' in email) > 1
    and length(trim(phone)) between 7 and 20
    and type in ('custom-order', 'contact')
    and length(trim(message)) between 10 and 4000
  );

drop policy if exists "enquiries admin read" on public.enquiries;
create policy "enquiries admin read"
  on public.enquiries for select
  to authenticated
  using (public.is_admin());

drop policy if exists "enquiries admin update" on public.enquiries;
create policy "enquiries admin update"
  on public.enquiries for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- Storage · public media bucket, writes limited to admins
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  12582912,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/svg+xml']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media public read" on storage.objects;
create policy "media public read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'media');

drop policy if exists "media admin upload" on storage.objects;
create policy "media admin upload"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media admin update" on storage.objects;
create policy "media admin update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media admin delete" on storage.objects;
create policy "media admin delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'media' and public.is_admin());

-- ----------------------------------------------------------------------------
-- Explicit grants (RLS still decides which rows are visible)
-- ----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.product_images,
  public.product_variants, public.inventory, public.store_settings,
  public.homepage_sections to anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.categories, public.products,
  public.product_images, public.product_variants, public.inventory,
  public.store_settings, public.homepage_sections, public.media_assets
  to authenticated;
grant select, update on public.orders, public.order_items, public.enquiries to authenticated;
grant insert on public.enquiries to anon, authenticated;

-- ----------------------------------------------------------------------------
-- Seed · only the seven real Fuzzy Blooms products, unpublished and unpriced.
-- Nothing is published until an admin adds a real image and a confirmed price.
-- ----------------------------------------------------------------------------

insert into public.categories (id, slug, title, description, featured, display_order, created_at, updated_at)
values
  ('cat_flowers', 'flowers', 'Forever Flowers',
   'Handmade fuzzy-wire blooms, single stems and customised bouquets made to keep.',
   true, 1, '2026-12-11T09:00:00Z', '2026-12-11T09:00:00Z'),
  ('cat_accessories', 'accessories', 'Cute Accessories',
   'Fuzzy floral hair clips, handmade phone covers and little wearable blooms.',
   true, 2, '2026-12-11T09:00:00Z', '2026-12-11T09:00:00Z'),
  ('cat_seasonal', 'seasonal-gifts', 'Seasonal Gifts',
   'Personalised Christmas trees, mini decorations and handmade seasonal gifting.',
   true, 3, '2026-12-11T09:00:00Z', '2026-12-11T09:00:00Z')
on conflict (id) do nothing;

insert into public.products (
  id, name, slug, description, category_id, price, compare_at_price, sku,
  active, featured, bestseller, seo_title, seo_description,
  instagram_source_url, customization_enabled, customization_label,
  created_at, updated_at
)
values
  ('prod_1', 'Forever Flower Single Stem', 'forever-flower-single-stem',
   'A handmade fuzzy-wire flower designed to last.', 'cat_flowers',
   null, null, '', false, false, false, '', '',
   'https://www.instagram.com/p/DYxJHK1PTDM/', false, '',
   '2026-12-11T09:00:00Z', '2026-12-11T09:00:00Z'),
  ('prod_2', 'Custom Forever Bouquet', 'custom-forever-bouquet',
   'A customised handmade bouquet for memorable gifting.', 'cat_flowers',
   null, null, '', false, false, false, '', '',
   'https://www.instagram.com/p/DgpmDGWggS0/', true,
   'Tell us your colours, flowers and gifting note',
   '2026-12-11T09:00:00Z', '2026-12-11T09:00:00Z'),
  ('prod_3', 'Forever Flower Desk Buddy', 'forever-flower-desk-buddy',
   'A cute handmade floral addition to a desk or room.', 'cat_flowers',
   null, null, '', false, false, false, '', '',
   'https://www.instagram.com/p/DYxJHK1PTDM/', false, '',
   '2026-12-11T09:00:00Z', '2026-12-11T09:00:00Z'),
  ('prod_4', 'Fuzzy Floral Hair Clips', 'fuzzy-floral-hair-clips',
   'Handmade fuzzy floral hair accessories.', 'cat_accessories',
   null, null, '', false, false, false, '', '',
   'https://www.instagram.com/p/Dgu3DlOAvZM/', false, '',
   '2026-12-11T09:00:00Z', '2026-12-11T09:00:00Z'),
  ('prod_5', 'Handmade Fuzzy Phone Cover', 'handmade-fuzzy-phone-cover',
   'A handmade fuzzy-wire phone cover.', 'cat_accessories',
   null, null, '', false, false, false, '', '',
   'https://www.instagram.com/p/DgsYce_ksnK/', true,
   'Tell us your phone model and colour palette',
   '2026-12-11T09:00:00Z', '2026-12-11T09:00:00Z'),
  ('prod_6', 'Personalised Photo Christmas Tree', 'personalised-photo-christmas-tree',
   'A personalised handmade Christmas tree featuring photos.', 'cat_seasonal',
   null, null, '', false, false, false, '', '',
   'https://www.instagram.com/p/Dgz5OjgBAna/', true,
   'Share the photos and names to include',
   '2026-12-11T09:00:00Z', '2026-12-11T09:00:00Z'),
  ('prod_7', 'Mini Fuzzy Christmas Tree', 'mini-fuzzy-christmas-tree',
   'A handmade mini Christmas decoration for gifting or desk decor.', 'cat_seasonal',
   null, null, '', false, false, false, '', '',
   'https://www.instagram.com/p/Dgm5gq5o5JQ/', false, '',
   '2026-12-11T09:00:00Z', '2026-12-11T09:00:00Z')
on conflict (id) do nothing;

insert into public.inventory (product_id, quantity, low_stock_threshold)
select id, 0, 3 from public.products
on conflict (product_id) do nothing;

insert into public.store_settings (
  id, store_name, logo_url, contact_email, whatsapp_number, instagram_url,
  shipping_fee, free_shipping_threshold, shipping_message, currency,
  payment_provider, payment_note, return_policy, cancellation_policy
)
values (
  'default', 'Fuzzy Blooms', null, null, null,
  'https://www.instagram.com/fuzzyblooms.21/',
  null, null,
  'Pan-India shipping. Shipping charges are confirmed before payment is taken.',
  'INR', 'none',
  'Online payment is not configured yet. Orders placed on this site are saved as order requests — no money is charged.',
  '', ''
)
on conflict (id) do nothing;

insert into public.homepage_sections (key, content)
values
  ('announcement', $json${
    "enabled": true,
    "messages": ["Handmade with love", "Pan-India shipping", "Custom orders welcome", "Flowers that never wilt"]
  }$json$::jsonb),
  ('hero', $json${
    "eyebrow": "Handmade fuzzy-wire flowers",
    "title": "Flowers that never wilt.",
    "subtitle": "Little handmade things. Big forever feelings.",
    "primary_cta_label": "Shop Forever Flowers",
    "primary_cta_href": "/collections/flowers",
    "secondary_cta_label": "Explore Gifts",
    "secondary_cta_href": "/shop",
    "image_url": null,
    "badge": "Handmade petal by petal"
  }$json$::jsonb),
  ('featured_collection_slugs', $json$["flowers", "accessories", "seasonal-gifts"]$json$::jsonb),
  ('featured_product_ids', $json$[]$json$::jsonb),
  ('story', $json${
    "title": "Handmade petal by petal.",
    "body": "Fuzzy Blooms began with a simple idea: gifting something that stays. Every bloom is shaped by hand from fuzzy wire — petal by petal, stem by stem — then turned into bouquets, hair clips and little seasonal keepsakes. No two pieces are quite the same, and that is the point.",
    "image_url": null
  }$json$::jsonb),
  ('promo_banners', $json$[
    {
      "id": "promo_custom",
      "title": "Made for your person.",
      "subtitle": "Customised bouquets, colours and gifting notes for the moments you want to keep.",
      "cta_label": "Start a custom order",
      "cta_href": "/contact?topic=custom",
      "image_url": null,
      "tone": "pink"
    },
    {
      "id": "promo_seasonal",
      "title": "Little seasonal keepsakes.",
      "subtitle": "Personalised trees, mini decorations and tiny handmade gifts for the festive corner.",
      "cta_label": "Explore seasonal gifts",
      "cta_href": "/collections/seasonal-gifts",
      "image_url": null,
      "tone": "blue"
    }
  ]$json$::jsonb),
  ('instagram', $json${
    "title": "From the Fuzzy Blooms feed",
    "subtitle": "New little blooms, studio peeks and custom pieces, straight from Instagram.",
    "items": [
      {
        "id": "ig_1",
        "caption": "Forever flowers",
        "url": "https://www.instagram.com/p/DYxJHK1PTDM/",
        "image_url": null
      },
      {
        "id": "ig_2",
        "caption": "Fuzzy floral hair clips",
        "url": "https://www.instagram.com/p/Dgu3DlOAvZM/",
        "image_url": null
      },
      {
        "id": "ig_3",
        "caption": "Personalised photo Christmas tree",
        "url": "https://www.instagram.com/p/Dgz5OjgBAna/",
        "image_url": null
      },
      {
        "id": "ig_4",
        "caption": "Mini fuzzy Christmas trees",
        "url": "https://www.instagram.com/p/Dgm5gq5o5JQ/",
        "image_url": null
      }
    ]
  }$json$::jsonb),
  ('footer', $json${
    "note": "Handmade fuzzy-wire flowers, accessories and little gifts. Made in India.",
    "signature": "Fuzzy Blooms"
  }$json$::jsonb)
on conflict (key) do nothing;

-- ----------------------------------------------------------------------------
-- Admin access · manual, intentional, never exposed through the browser
-- ----------------------------------------------------------------------------
-- 1. Create the admin user in Supabase Dashboard → Authentication → Users.
-- 2. Promote the matching profile once:
--
--    update public.profiles
--    set role = 'admin'
--    where email = 'you@example.com';
--
-- There is no public sign-up and no way for a signed-in customer to promote
-- themselves: `profiles` has read policies only, and role changes require SQL.
-- To revoke access, set role back to 'customer' (and/or delete the auth user).
-- ----------------------------------------------------------------------------
