-- =====================================================================
-- 004: Judul & deskripsi kartu preview (Facebook/WhatsApp) per produk.
-- Opsional. Kosong → judul memakai nama produk, deskripsi memakai harga.
-- Jalankan manual di Supabase SQL Editor. Aman dijalankan ulang.
-- =====================================================================

alter table public.products
  add column if not exists preview_title text,
  add column if not exists preview_description text;

alter table public.products drop constraint if exists products_preview_title_len;
alter table public.products
  add constraint products_preview_title_len
  check (preview_title is null or length(preview_title) <= 100);

alter table public.products drop constraint if exists products_preview_description_len;
alter table public.products
  add constraint products_preview_description_len
  check (preview_description is null or length(preview_description) <= 200);

-- Supaya PostgREST langsung mengenali kolom baru.
notify pgrst, 'reload schema';
