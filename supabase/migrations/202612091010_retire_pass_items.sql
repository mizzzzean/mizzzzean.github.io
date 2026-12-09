-- 雪卡不再出租：旧的雪卡数据都留着（不删），但任何函数都不再返回雪卡，也不能把雪卡重新上架。
-- Ski passes (epic / ikon / summit) are no longer rented. Every old row is kept (nothing deleted), but no
-- function returns a pass listing, a pass alert or a booking on a pass listing, and a hidden pass listing can't
-- be shown again. 「其他物品」(pass_brand = 'other', name typed by the user in pass_product) and notes are not touched.
-- Written by helper 2 on puppy/security, 2026-12-09. Migration written, not applied; tested on local Postgres
-- with Supabase stubs only, untested against the real schema.
--
-- What it does:
--   1. Hides any pass listing still showing (202612090324_gear_migration already did this once; the old status is
--      saved in listings_pass_backup, so it can be put back by hand). Constraints are not changed.
--   2. set_listing_status / admin_set_status: refuse to show a pass listing again.
--   3. my_listings, admin_list, my_bookings, my_alerts: leave pass items out.
--   New pass listings and alerts are already refused (_clean and add_alert accept gear types only).
-- Run order: after S1. Before 202612091020_booking_holds.sql (which keeps these filters).
-- Undo: fix forward with a new migration (restore the old function bodies; listings_pass_backup has the old status).

begin;

create table if not exists listings_pass_backup (id uuid primary key, status text not null, saved_at timestamptz not null default now());
alter table listings_pass_backup enable row level security;
revoke all on listings_pass_backup from anon, authenticated;
insert into listings_pass_backup(id, status)
  select id, status from listings where pass_brand in ('epic','ikon','summit') on conflict (id) do nothing;
update listings set status = 'hidden' where pass_brand in ('epic','ikon','summit') and status <> 'hidden';

create or replace function set_listing_status(listing_id uuid, new_status text) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  if new_status not in ('active','hidden') then raise exception '状态有误'; end if;
  if new_status = 'active' and exists (select 1 from listings l where l.id = set_listing_status.listing_id and l.pass_brand in ('epic','ikon','summit')) then
    raise exception '雪卡已经不能出租了';
  end if;
  update listings set status = new_status, updated_at = now() where id = listing_id and owner_id = me;
  if not found then raise exception '找不到这件东西'; end if;
end $$;

create or replace function admin_set_status(pw text, listing_id uuid, new_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform _check_admin(pw);
  if new_status not in ('active','hidden') then raise exception '状态有误'; end if;
  if new_status = 'active' and exists (select 1 from listings l where l.id = admin_set_status.listing_id and l.pass_brand in ('epic','ikon','summit')) then
    raise exception '雪卡已经不能出租了';
  end if;
  update listings set status = new_status, updated_at = now() where id = listing_id;
end $$;

create or replace function my_listings() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  return coalesce((select jsonb_agg(_full_json(l) order by l.created_at desc) from listings l
                   where l.owner_id = me and l.pass_brand not in ('epic','ikon','summit')), '[]');
end $$;

create or replace function admin_list(pw text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform _check_admin(pw);
  return coalesce((select jsonb_agg(_full_json(l) order by l.created_at desc) from listings l
                   where l.pass_brand not in ('epic','ikon','summit')), '[]');
end $$;

create or replace function my_bookings() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  return coalesce((select jsonb_agg(jsonb_build_object(
      'listing_id', l.id, 'day', d.day, 'status', d.status, 'note', d.note, 'pass_brand', l.pass_brand, 'pass_product', l.pass_product, 'gender', l.gender,
      'nickname', l.nickname, 'city', l.city, 'price', l.price, 'price_weekend', l.price_weekend, 'currency', l.currency,
      'wechat', case when d.status = 'booked' then l.wechat else '' end,
      'instagram', case when d.status = 'booked' then l.instagram else '' end,
      'xhs', case when d.status = 'booked' then l.xhs else '' end) order by d.day)
    from listing_days d join listings l on l.id = d.listing_id
    where d.booked_by = me and d.status in ('pending','booked') and l.pass_brand not in ('epic','ikon','summit')), '[]');
end $$;

create or replace function my_alerts() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_agg(jsonb_build_object('id', id, 'pass_product', pass_product, 'gender', gender, 'day', day, 'intro', intro, 'notified', notified_at is not null) order by day)
                   from alerts where user_id = _me() and day >= current_date - 1
                     and pass_product not in ('epic','ikon','summit')), '[]'::jsonb)
$$;

revoke execute on function set_listing_status(uuid, text) from public, anon;
revoke execute on function my_listings() from public, anon;
revoke execute on function my_bookings() from public, anon;
revoke execute on function my_alerts() from public, anon;
grant execute on function set_listing_status(uuid, text) to authenticated;
grant execute on function my_listings() to authenticated;
grant execute on function my_bookings() to authenticated;
grant execute on function my_alerts() to authenticated;
-- admin_*: signed-in only once 202612091000_admin_gate_account.sql has run; until then keep today's grants.
revoke execute on function admin_set_status(text, uuid, text) from public;
revoke execute on function admin_list(text) from public;

commit;

notify pgrst, 'reload schema';
