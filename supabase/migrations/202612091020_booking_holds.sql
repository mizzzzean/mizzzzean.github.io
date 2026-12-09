-- 预约 48 小时内没被同意就自动取消；每人每小时最多 10 次预约；同一个人约同一件东西，一天只给物主发一封邮件。
-- Unanswered booking requests expire after 48 hours; at most 10 requests per person per hour; the owner gets
-- one email per renter and item per day, not one per request.
-- Written by helper 2 on puppy/security, 2026-12-09. Migration written, not applied; tested on local Postgres
-- with Supabase stubs only, untested against the real schema.
--
-- What it does:
--   1. listing_days.expires_at (when a pending request lapses) and listing_days.request_id (the days asked for in
--      one go share it; used by approve_request in 202612091030). Requests already pending get 48 hours from
--      the moment this runs, and a request_id per (listing, renter, booked_at).
--   2. Expired requests count as free days with no cron job: the two list views treat them as open, and
--      _expire_holds() turns them back into 'available' whenever someone books, lists, or opens their bookings.
--   3. book_days: refuses an 11th request within an hour (table booking_requests keeps 30 days of request times,
--      not readable through the API); emails the owner only for the first request per renter and item within
--      24 hours; now returns {request_id, expires_at} (was void; the page ignores the value before this runs).
--   4. Owners see expires_at and request_id on each day (my_listings); renters see them in my_bookings.
--   5. Both views also leave out ski passes (rule from 202612091010_retire_pass_items.sql).
-- Keeps: helper 3's `size` column in both views (202612090640_listing_size.sql) and the pass filters of
-- 202612091010_retire_pass_items.sql.
-- Run order: after 202612090640_listing_size.sql (S4) and 202612091010_retire_pass_items.sql.
-- If skipped: requests stay pending until the owner answers, as today.
-- Undo: fix forward with a new migration (restore the old bodies; the new columns and table can stay).

begin;

alter table listing_days add column if not exists expires_at timestamptz;
alter table listing_days add column if not exists request_id uuid;
create index if not exists listing_days_pending_exp_idx on listing_days (expires_at) where status = 'pending';
create index if not exists listing_days_request_idx on listing_days (request_id) where request_id is not null;

update listing_days set expires_at = now() + interval '48 hours' where status = 'pending' and expires_at is null;
with g as (
  select listing_id, booked_by, booked_at, gen_random_uuid() as rid
  from listing_days where status in ('pending','booked') and request_id is null
  group by listing_id, booked_by, booked_at)
update listing_days d set request_id = g.rid
from g
where d.listing_id = g.listing_id and d.booked_by is not distinct from g.booked_by and d.booked_at is not distinct from g.booked_at
  and d.status in ('pending','booked') and d.request_id is null;

create table if not exists booking_requests (
  id         uuid primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  listing_id uuid not null references listings(id) on delete cascade,
  emailed    boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists booking_requests_user_idx on booking_requests (user_id, created_at);
alter table booking_requests enable row level security;
revoke all on booking_requests from anon, authenticated;

-- Views: same columns as 202612090640_listing_size.sql; an expired request counts as an open day.
create or replace view public_listings as   -- 没有联系方式：对方同意预约后，才在 my_bookings 里给
select l.id, l.pass_brand, l.pass_product, l.gender, l.resorts, l.city, l.nickname,
       l.price, l.price_weekend, l.currency, l.notes, l.notes_weekend,
       l.created_at, l.updated_at,
       coalesce((select array_agg(d.day order by d.day) from listing_days d
                 where d.listing_id = l.id
                   and (d.status = 'available' or (d.status = 'pending' and d.expires_at < now()))
                   and d.day >= current_date - 1), '{}') as available_days,
       coalesce(l.owner_id = auth.uid(), false) as is_mine, l.pinned, l.vibe, l.size
from listings l
where l.status = 'active' and l.pass_brand not in ('epic','ikon','summit');

create or replace view guest_listings as
select l.id, l.pass_brand, l.pass_product, l.gender, l.created_at, l.updated_at, l.pinned, l.vibe, l.size
from listings l
where l.status = 'active' and l.pass_brand not in ('epic','ikon','summit')
  and exists (select 1 from listing_days d where d.listing_id = l.id
              and (d.status = 'available' or (d.status = 'pending' and d.expires_at < now()))
              and d.day >= current_date - 1);

revoke all on public_listings from anon, authenticated;
grant select on public_listings to authenticated;
revoke all on guest_listings from anon, authenticated;
grant select on guest_listings to anon, authenticated;

-- Turn expired requests back into open days, then tell people waiting for those days.
create or replace function _expire_holds() returns void
language plpgsql security definer set search_path = public as $$
declare ids uuid[]; lid uuid;
begin
  with x as (
    update listing_days set status = 'available', booked_by = null, booker_email = '', booked_at = null, note = '',
                            expires_at = null, request_id = null
     where status = 'pending' and expires_at < now()
    returning listing_id)
  select array_agg(distinct listing_id) into ids from x;
  if ids is null then return; end if;
  foreach lid in array ids loop perform _notify_alerts(lid); end loop;
end $$;

create or replace function _set_days(lid uuid, days jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if days is null then days := '[]'; end if;
  if jsonb_typeof(days) <> 'array' or jsonb_array_length(days) > 400 then raise exception '日期太多了'; end if;
  perform _expire_holds();
  delete from listing_days where listing_id = lid and status not in ('pending','booked');   -- 有人预约的日子不动
  insert into listing_days(listing_id, day, status, renter, price, deposit, deposit_amount, deposit_back, note)
  select distinct on ((x->>'day')::date) lid, (x->>'day')::date,
         case when x->>'status' = 'rented' then 'rented' else 'available' end,
         left(trim(coalesce(x->>'renter', '')), 60),
         _num(x->>'price'),
         coalesce((x->>'deposit')::boolean, false),
         _num(x->>'deposit_amount'),
         coalesce((x->>'deposit_back')::boolean, false),
         left(trim(coalesce(x->>'note', '')), 200)
  from jsonb_array_elements(days) x
  where (x->>'day')::date between current_date - 400 and current_date + 550
  order by (x->>'day')::date
  on conflict (listing_id, day) do nothing;
  perform _notify_alerts(lid);
end $$;

create or replace function _days_json(lid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'day', day, 'status', status, 'renter', renter, 'price', price, 'deposit', deposit,
           'deposit_amount', deposit_amount, 'deposit_back', deposit_back, 'note', note,
           'booker_email', booker_email, 'booked_at', booked_at,
           'expires_at', expires_at, 'request_id', request_id) order by day), '[]')
  from listing_days where listing_id = lid
$$;

drop function if exists book_days(uuid, date[], text);   -- 返回值从 void 改成 jsonb，必须先删再建
create function book_days(listing_id uuid, days date[], note text default '') returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := _me(); l listings; n int; my_email text; owner_email text; day_list text;
        rid uuid := gen_random_uuid(); exp timestamptz := now() + interval '48 hours'; send boolean;
begin
  if days is null or coalesce(array_length(days, 1), 0) = 0 then raise exception '请先选日期'; end if;
  if array_length(days, 1) > 31 then raise exception '一次最多预约 31 天'; end if;
  select * into l from listings x where x.id = book_days.listing_id and x.status = 'active' and x.pass_brand not in ('epic','ikon','summit');
  if l.id is null then raise exception '找不到这件东西'; end if;
  if l.owner_id = me then raise exception '不能预约自己的东西'; end if;
  if (select count(*) from booking_requests r where r.user_id = me and r.created_at > now() - interval '1 hour') >= 10 then
    raise exception '一小时内预约太多次了，过一会儿再试';
  end if;
  perform _expire_holds();
  select count(*) into n from listing_days d join listings x on x.id = d.listing_id
   where d.booked_by = me and d.status in ('pending','booked') and d.day >= current_date and x.pass_brand not in ('epic','ikon','summit');
  if n + array_length(days, 1) > 60 then raise exception '你预约的天数太多了，先取消一些再约'; end if;
  select email into my_email from auth.users where id = me;
  update listing_days d set status = 'pending', booked_by = me, booker_email = coalesce(my_email, ''),
         note = left(trim(coalesce(book_days.note, '')), 200), booked_at = now(), expires_at = exp, request_id = rid
   where d.listing_id = book_days.listing_id and d.day = any(days) and d.status = 'available' and d.day >= current_date - 1;
  get diagnostics n = row_count;
  if n <> (select count(distinct x) from unnest(days) x) then raise exception '有的日期刚被别人约走了，请刷新再选'; end if;
  send := l.owner_id is not null and not exists (
    select 1 from booking_requests r where r.user_id = me and r.listing_id = l.id and r.emailed and r.created_at > now() - interval '1 day');
  insert into booking_requests(id, user_id, listing_id, emailed) values (rid, me, l.id, send);
  delete from booking_requests where created_at < now() - interval '30 days';
  if send then
    select email into owner_email from auth.users where id = l.owner_id;
    select string_agg(to_char(x, 'MM/DD'), '、' order by x) into day_list from (select distinct unnest(days) x) t;
    if owner_email is not null then
      perform _queue_mail(l.owner_id, owner_email,
        '有人想预约你的雪具，等你同意：' || day_list,
        coalesce(my_email, '有人') || ' 想预约你的 ' || _item_name(l.pass_brand, l.pass_product) || '，日期：' || day_list || '。'
        || case when trim(coalesce(book_days.note, '')) <> '' then E'\n留言：' || left(trim(book_days.note), 200) else '' end
        || E'\n你同意了才算数，48 小时内没同意会自动取消。打开 beforeitmelts，点右上角头像，在「我的雪具」里点同意或拒绝。');
    end if;
  end if;
  return jsonb_build_object('request_id', rid, 'expires_at', exp);
end $$;

create or replace function approve_booking(listing_id uuid, day date) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me(); to_mail text; to_uid uuid; prod text;
begin
  perform _expire_holds();
  update listing_days d set status = 'booked', expires_at = null
   where d.listing_id = approve_booking.listing_id and d.day = approve_booking.day and d.status = 'pending'
     and exists (select 1 from listings l where l.id = d.listing_id and l.owner_id = me)
  returning d.booker_email, d.booked_by into to_mail, to_uid;
  if not found then raise exception '找不到这个预约'; end if;
  select _item_name(pass_brand, pass_product) into prod from listings where id = approve_booking.listing_id;
  if coalesce(to_mail, '') <> '' then
    perform _queue_mail(to_uid, to_mail,
      '你的预约已确认：' || to_char(approve_booking.day, 'MM/DD'),
      '对方同意了你 ' || to_char(approve_booking.day, 'MM/DD') || ' 的 ' || prod || ' 预约。' || E'\n打开 beforeitmelts，在「我的预约」里可以看到对方的联系方式。');
  end if;
end $$;

create or replace function cancel_booking(listing_id uuid, day date) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  update listing_days d set status = 'available', booked_by = null, booker_email = '', booked_at = null, note = '',
                            expires_at = null, request_id = null
   where d.listing_id = cancel_booking.listing_id and d.day = cancel_booking.day and d.status in ('pending','booked')
     and (d.booked_by = me or exists (select 1 from listings l where l.id = d.listing_id and l.owner_id = me));
  if not found then raise exception '找不到这个预约'; end if;
  perform _notify_alerts(cancel_booking.listing_id);
end $$;

create or replace function my_listings() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  perform _expire_holds();
  return coalesce((select jsonb_agg(_full_json(l) order by l.created_at desc) from listings l
                   where l.owner_id = me and l.pass_brand not in ('epic','ikon','summit')), '[]');
end $$;

create or replace function my_bookings() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  perform _expire_holds();
  return coalesce((select jsonb_agg(jsonb_build_object(
      'listing_id', l.id, 'day', d.day, 'status', d.status, 'note', d.note, 'pass_brand', l.pass_brand, 'pass_product', l.pass_product, 'gender', l.gender,
      'nickname', l.nickname, 'city', l.city, 'price', l.price, 'price_weekend', l.price_weekend, 'currency', l.currency,
      'expires_at', case when d.status = 'pending' then d.expires_at end, 'request_id', d.request_id,
      'wechat', case when d.status = 'booked' then l.wechat else '' end,
      'instagram', case when d.status = 'booked' then l.instagram else '' end,
      'xhs', case when d.status = 'booked' then l.xhs else '' end) order by d.day)
    from listing_days d join listings l on l.id = d.listing_id
    where d.booked_by = me and d.status in ('pending','booked') and l.pass_brand not in ('epic','ikon','summit')), '[]');
end $$;

revoke execute on function _expire_holds() from public, anon, authenticated;
revoke execute on function _set_days(uuid, jsonb) from public, anon, authenticated;
revoke execute on function _days_json(uuid) from public, anon, authenticated;
revoke execute on function book_days(uuid, date[], text) from public, anon;
revoke execute on function approve_booking(uuid, date) from public, anon;
revoke execute on function cancel_booking(uuid, date) from public, anon;
revoke execute on function my_listings() from public, anon;
revoke execute on function my_bookings() from public, anon;
grant execute on function book_days(uuid, date[], text) to authenticated;
grant execute on function approve_booking(uuid, date) to authenticated;
grant execute on function cancel_booking(uuid, date) to authenticated;
grant execute on function my_listings() to authenticated;
grant execute on function my_bookings() to authenticated;

commit;

notify pgrst, 'reload schema';
