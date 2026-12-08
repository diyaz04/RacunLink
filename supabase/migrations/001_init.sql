-- =====================================================================
-- RacunLink — 001_init.sql
-- Tabel, index, RLS (khusus admin), bucket storage, dan seed awal.
--
-- Cara pakai: Supabase → SQL Editor → New query → tempel seluruh isi
-- file ini → Run. Aman dijalankan ulang (idempotent).
--
-- Setelah membuat user admin (Step 3), daftarkan sebagai admin:
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'EMAIL-ADMIN-KAMU';
-- =====================================================================

-- ---------------------------------------------------------------------
-- Admin: hanya user yang terdaftar di tabel ini yang boleh mengakses data.
-- Jadi walau sign-up tidak sengaja aktif, user baru tetap tidak bisa apa-apa.
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------
-- Trigger updated_at
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- categories
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------
create table if not exists public.products (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name          text not null check (length(trim(name)) > 0),
  price         numeric(14, 0) check (price is null or price >= 0),
  affiliate_url text not null check (affiliate_url ~ '^https://'),
  image_path    text,
  category_id   uuid references public.categories (id) on delete set null,
  is_active     boolean not null default true,
  expires_at    timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create index if not exists products_category_id_idx on public.products (category_id);

-- ---------------------------------------------------------------------
-- clicks (hanya klik manusia; ditulis server memakai service role)
-- ---------------------------------------------------------------------
create table if not exists public.clicks (
  id         bigint generated always as identity primary key,
  product_id uuid references public.products (id) on delete cascade,
  source     text not null default 'direct' check (source in ('fb', 'wa', 'direct')),
  referer    text,
  user_agent text,
  ip_hash    text,
  created_at timestamptz not null default now()
);

create index if not exists clicks_product_id_created_at_idx on public.clicks (product_id, created_at);
create index if not exists clicks_created_at_idx on public.clicks (created_at);

-- ---------------------------------------------------------------------
-- caption_templates (maks satu default)
-- ---------------------------------------------------------------------
create table if not exists public.caption_templates (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(trim(name)) > 0),
  body       text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists caption_templates_one_default_idx
  on public.caption_templates (is_default) where is_default;

-- ---------------------------------------------------------------------
-- domains (maks satu primary)
-- ---------------------------------------------------------------------
create table if not exists public.domains (
  id         uuid primary key default gen_random_uuid(),
  domain     text not null unique check (domain = lower(domain) and domain !~ '[/:\s]'),
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists domains_one_primary_idx
  on public.domains (is_primary) where is_primary;

-- ---------------------------------------------------------------------
-- settings (selalu satu baris, id = 1)
-- ---------------------------------------------------------------------
create table if not exists public.settings (
  id                    int primary key default 1 check (id = 1),
  default_affiliate_url text check (default_affiliate_url is null or default_affiliate_url ~ '^https://'),
  site_name             text not null default 'RacunLink'
);

-- ---------------------------------------------------------------------
-- Hak akses dasar: anon tidak boleh apa pun, authenticated disaring RLS.
-- ---------------------------------------------------------------------
revoke all on
  public.admins, public.categories, public.products, public.clicks,
  public.caption_templates, public.domains, public.settings
from anon;

grant select, insert, update, delete on
  public.categories, public.products, public.clicks,
  public.caption_templates, public.domains, public.settings
to authenticated;

grant select on public.admins to authenticated;

grant all on
  public.admins, public.categories, public.products, public.clicks,
  public.caption_templates, public.domains, public.settings
to service_role;

grant usage, select on sequence public.clicks_id_seq to authenticated, service_role;

-- ---------------------------------------------------------------------
-- RLS: semua tabel dikunci, hanya admin (is_admin()) yang boleh akses.
-- Service role (dipakai route /p/[slug]) otomatis melewati RLS.
-- ---------------------------------------------------------------------
alter table public.admins            enable row level security;
alter table public.categories        enable row level security;
alter table public.products          enable row level security;
alter table public.clicks            enable row level security;
alter table public.caption_templates enable row level security;
alter table public.domains           enable row level security;
alter table public.settings          enable row level security;

-- admins: admin hanya bisa melihat dirinya sendiri; tambah/hapus admin lewat SQL Editor.
drop policy if exists "admin lihat diri sendiri" on public.admins;
create policy "admin lihat diri sendiri" on public.admins
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "admin akses penuh" on public.categories;
create policy "admin akses penuh" on public.categories
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "admin akses penuh" on public.products;
create policy "admin akses penuh" on public.products
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "admin akses penuh" on public.clicks;
create policy "admin akses penuh" on public.clicks
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "admin akses penuh" on public.caption_templates;
create policy "admin akses penuh" on public.caption_templates
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "admin akses penuh" on public.domains;
create policy "admin akses penuh" on public.domains
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "admin akses penuh" on public.settings;
create policy "admin akses penuh" on public.settings
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- Storage: bucket product-images
-- Baca publik (lewat URL publik), tulis/hapus hanya admin. Maks 5 MB.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public             = excluded.public,
  file_size_limit    = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "product-images admin select" on storage.objects;
create policy "product-images admin select" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));

drop policy if exists "product-images admin insert" on storage.objects;
create policy "product-images admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.is_admin()));

drop policy if exists "product-images admin update" on storage.objects;
create policy "product-images admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()))
  with check (bucket_id = 'product-images' and (select public.is_admin()));

drop policy if exists "product-images admin delete" on storage.objects;
create policy "product-images admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));

-- ---------------------------------------------------------------------
-- Seed
-- ---------------------------------------------------------------------
insert into public.settings (id) values (1)
on conflict (id) do nothing;

insert into public.caption_templates (name, body, is_default)
select 'Default', '🔥 {nama} cuma {harga}! Cek di sini 👉 {link}', true
where not exists (select 1 from public.caption_templates where is_default);
