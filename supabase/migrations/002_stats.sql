-- =====================================================================
-- RacunLink — 002_stats.sql
-- Fungsi statistik klik per produk. Semua tanggal dalam WIB (Asia/Jakarta).
-- SECURITY INVOKER: tunduk pada RLS, jadi hanya admin yang mendapat data.
--
-- Cara pakai: Supabase → SQL Editor → New query → tempel seluruh isi
-- file ini → Run. Aman dijalankan ulang.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Rekap klik per produk dalam rentang tanggal WIB (inklusif).
-- Default: 30 hari terakhir (termasuk hari ini).
-- p_product_id null = semua produk.
-- ---------------------------------------------------------------------
create or replace function public.product_click_stats(
  p_from       date default ((now() at time zone 'Asia/Jakarta')::date - 29),
  p_to         date default ((now() at time zone 'Asia/Jakarta')::date),
  p_product_id uuid default null
)
returns table (
  product_id    uuid,
  total         bigint,
  unique_clicks bigint,
  fb            bigint,
  wa            bigint,
  direct        bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    c.product_id,
    count(*)                                       as total,
    count(distinct c.ip_hash)                      as unique_clicks,
    count(*) filter (where c.source = 'fb')        as fb,
    count(*) filter (where c.source = 'wa')        as wa,
    count(*) filter (where c.source = 'direct')    as direct
  from public.clicks c
  where c.product_id is not null
    and c.created_at >= (p_from::timestamp at time zone 'Asia/Jakarta')
    and c.created_at <  ((p_to + 1)::timestamp at time zone 'Asia/Jakarta')
    and (p_product_id is null or c.product_id = p_product_id)
  group by c.product_id;
$$;

-- ---------------------------------------------------------------------
-- Ringkasan satu produk: total sepanjang waktu, unik, hari ini, 30 hari.
-- ---------------------------------------------------------------------
create or replace function public.product_click_summary(p_product_id uuid)
returns table (
  total         bigint,
  unique_clicks bigint,
  today         bigint,
  last_30       bigint,
  fb_30         bigint,
  wa_30         bigint,
  direct_30     bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with b as (
    select
      ((now() at time zone 'Asia/Jakarta')::date)::timestamp at time zone 'Asia/Jakarta'        as today_start,
      ((now() at time zone 'Asia/Jakarta')::date - 29)::timestamp at time zone 'Asia/Jakarta'   as d30_start
  )
  select
    count(c.id)                                                                       as total,
    count(distinct c.ip_hash)                                                      as unique_clicks,
    count(c.id) filter (where c.created_at >= b.today_start)                          as today,
    count(c.id) filter (where c.created_at >= b.d30_start)                            as last_30,
    count(c.id) filter (where c.created_at >= b.d30_start and c.source = 'fb')        as fb_30,
    count(c.id) filter (where c.created_at >= b.d30_start and c.source = 'wa')        as wa_30,
    count(c.id) filter (where c.created_at >= b.d30_start and c.source = 'direct')    as direct_30
  from b
  left join public.clicks c on c.product_id = p_product_id
  group by b.today_start, b.d30_start;
$$;

-- ---------------------------------------------------------------------
-- Klik harian satu produk (hari tanpa klik tetap muncul dengan 0).
-- ---------------------------------------------------------------------
create or replace function public.product_daily_clicks(
  p_product_id uuid,
  p_from       date default ((now() at time zone 'Asia/Jakarta')::date - 29),
  p_to         date default ((now() at time zone 'Asia/Jakarta')::date)
)
returns table (
  day           date,
  total         bigint,
  unique_clicks bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with days as (
    select gs::date as day
    from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') as gs
  ),
  agg as (
    select
      (c.created_at at time zone 'Asia/Jakarta')::date as day,
      count(*)                                          as total,
      count(distinct c.ip_hash)                         as unique_clicks
    from public.clicks c
    where c.product_id = p_product_id
      and c.created_at >= (p_from::timestamp at time zone 'Asia/Jakarta')
      and c.created_at <  ((p_to + 1)::timestamp at time zone 'Asia/Jakarta')
    group by 1
  )
  select d.day, coalesce(a.total, 0), coalesce(a.unique_clicks, 0)
  from days d
  left join agg a on a.day = d.day
  order by d.day;
$$;

-- Hak akses: hanya user login (RLS di tabel clicks tetap menyaring ke admin).
revoke all on function public.product_click_stats(date, date, uuid) from public, anon;
revoke all on function public.product_click_summary(uuid)           from public, anon;
revoke all on function public.product_daily_clicks(uuid, date, date) from public, anon;

grant execute on function public.product_click_stats(date, date, uuid)  to authenticated;
grant execute on function public.product_click_summary(uuid)            to authenticated;
grant execute on function public.product_daily_clicks(uuid, date, date) to authenticated;

-- Service role (dipakai server, mis. export) juga boleh memanggil.
grant execute on function public.product_click_stats(date, date, uuid)  to service_role;
grant execute on function public.product_click_summary(uuid)            to service_role;
grant execute on function public.product_daily_clicks(uuid, date, date) to service_role;
