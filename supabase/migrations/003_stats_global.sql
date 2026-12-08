-- =====================================================================
-- RacunLink — 003_stats_global.sql
-- Fungsi agregasi untuk halaman Statistik. Semua tanggal & jam dalam WIB.
-- Rentang: p_from s.d. p_to (tanggal WIB, inklusif).
-- SECURITY INVOKER: tunduk pada RLS (hanya admin).
--
-- Cara pakai: Supabase → SQL Editor → New query → tempel → Run.
-- Aman dijalankan ulang.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Ringkasan: total, unik, per sumber, dan jumlah produk aktif saat ini.
-- ---------------------------------------------------------------------
create or replace function public.global_click_summary(p_from date, p_to date)
returns table (
  total           bigint,
  unique_clicks   bigint,
  fb              bigint,
  wa              bigint,
  direct          bigint,
  active_products bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    count(c.id)                                     as total,
    count(distinct c.ip_hash)                       as unique_clicks,
    count(c.id) filter (where c.source = 'fb')      as fb,
    count(c.id) filter (where c.source = 'wa')      as wa,
    count(c.id) filter (where c.source = 'direct')  as direct,
    (
      select count(*)
      from public.products p
      where p.is_active and (p.expires_at is null or p.expires_at > now())
    )                                               as active_products
  from public.clicks c
  where c.created_at >= (p_from::timestamp at time zone 'Asia/Jakarta')
    and c.created_at <  ((p_to + 1)::timestamp at time zone 'Asia/Jakarta');
$$;

-- ---------------------------------------------------------------------
-- Klik harian semua produk (hari tanpa klik = 0).
-- ---------------------------------------------------------------------
create or replace function public.global_daily_clicks(p_from date, p_to date)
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
    where c.created_at >= (p_from::timestamp at time zone 'Asia/Jakarta')
      and c.created_at <  ((p_to + 1)::timestamp at time zone 'Asia/Jakarta')
    group by 1
  )
  select d.day, coalesce(a.total, 0), coalesce(a.unique_clicks, 0)
  from days d
  left join agg a on a.day = d.day
  order by d.day;
$$;

-- ---------------------------------------------------------------------
-- Klik per jam 00–23 WIB (jam tanpa klik = 0).
-- ---------------------------------------------------------------------
create or replace function public.global_hourly_clicks(p_from date, p_to date)
returns table (
  hour  int,
  total bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with hours as (
    select generate_series(0, 23) as hour
  ),
  agg as (
    select
      extract(hour from (c.created_at at time zone 'Asia/Jakarta'))::int as hour,
      count(*)                                                          as total
    from public.clicks c
    where c.created_at >= (p_from::timestamp at time zone 'Asia/Jakarta')
      and c.created_at <  ((p_to + 1)::timestamp at time zone 'Asia/Jakarta')
    group by 1
  )
  select h.hour, coalesce(a.total, 0)
  from hours h
  left join agg a on a.hour = h.hour
  order by h.hour;
$$;

-- ---------------------------------------------------------------------
-- Produk teratas berdasarkan klik dalam rentang.
-- ---------------------------------------------------------------------
create or replace function public.top_products(p_from date, p_to date, p_limit int default 10)
returns table (
  product_id    uuid,
  name          text,
  slug          text,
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
    p.id,
    p.name,
    p.slug,
    count(*)                                       as total,
    count(distinct c.ip_hash)                      as unique_clicks,
    count(*) filter (where c.source = 'fb')        as fb,
    count(*) filter (where c.source = 'wa')        as wa,
    count(*) filter (where c.source = 'direct')    as direct
  from public.clicks c
  join public.products p on p.id = c.product_id
  where c.created_at >= (p_from::timestamp at time zone 'Asia/Jakarta')
    and c.created_at <  ((p_to + 1)::timestamp at time zone 'Asia/Jakarta')
  group by p.id, p.name, p.slug
  order by count(*) desc, p.name
  limit greatest(1, least(coalesce(p_limit, 10), 100));
$$;

-- ---------------------------------------------------------------------
-- Hak akses
-- ---------------------------------------------------------------------
revoke all on function public.global_click_summary(date, date)  from public, anon;
revoke all on function public.global_daily_clicks(date, date)   from public, anon;
revoke all on function public.global_hourly_clicks(date, date)  from public, anon;
revoke all on function public.top_products(date, date, int)     from public, anon;

grant execute on function public.global_click_summary(date, date)  to authenticated, service_role;
grant execute on function public.global_daily_clicks(date, date)   to authenticated, service_role;
grant execute on function public.global_hourly_clicks(date, date)  to authenticated, service_role;
grant execute on function public.top_products(date, date, int)     to authenticated, service_role;
