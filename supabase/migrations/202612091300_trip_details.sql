-- 租借详情（选填）：规则（选几条）、押金、在别的地方还、一般几点取/还。只加东西，不改已有的函数逻辑。
-- Optional trip details on listings: preset rules, deposit, a different return place, usual pickup/return time of day.
-- Additive only. public_listings and my_bookings are copied exactly from 202612091020_booking_holds.sql with the new
-- columns/keys appended at the end; guest_listings is NOT changed. Owners set the values with set_listing_trip().
-- Page behaviour: without this file the post form has no 「租借规则」 card and 详情 shows the owner's notes and 「跟对方约好」.
-- Undo: fix forward with a new migration (drop the function, recreate both from 202612091020 without the new parts, drop the columns).
begin;
alter table listings add column if not exists rules text[] not null default '{}';
alter table listings add column if not exists deposit numeric(8,2);            -- null = 不要押金
alter table listings add column if not exists return_city text;                -- null/'' = 在同一个地方还
alter table listings add column if not exists pickup_slot text not null default '';
alter table listings add column if not exists return_slot text not null default '';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'listings_rules_codes') then
    alter table listings add constraint listings_rules_codes check (rules <@ array['wax_ok','wax_needed','dry','late_tell','late_day','wear_ok','damage_pay','no_lend']::text[] and cardinality(rules) <= 8);
    alter table listings add constraint listings_deposit_range check (deposit is null or (deposit >= 0 and deposit <= 2000));
    alter table listings add constraint listings_return_len check (return_city is null or char_length(return_city) <= 60);
    alter table listings add constraint listings_slots check (pickup_slot in ('','am','pm','eve') and return_slot in ('','am','pm','eve'));
  end if;
end $$;
-- public_listings: copy of 202612091020_booking_holds.sql's definition, then the five columns appended at the end
create or replace view public_listings as
select l.id, l.pass_brand, l.pass_product, l.gender, l.resorts, l.city, l.nickname,
       l.price, l.price_weekend, l.currency, l.notes, l.notes_weekend,
       l.created_at, l.updated_at,
       coalesce((select array_agg(d.day order by d.day) from listing_days d
                 where d.listing_id = l.id
                   and (d.status = 'available' or (d.status = 'pending' and d.expires_at < now()))
                   and d.day >= current_date - 1), '{}') as available_days,
       coalesce(l.owner_id = auth.uid(), false) as is_mine, l.pinned, l.vibe, l.size,
       l.rules, l.deposit, l.return_city, l.pickup_slot, l.return_slot
from listings l
where l.status = 'active' and l.pass_brand not in ('epic','ikon','summit');
revoke all on public_listings from anon, authenticated;
grant select on public_listings to authenticated;
-- guest_listings: NOT changed (guests see no place, price or rules).
-- my_bookings: 202612091020's body plus five keys at the end, so the renter's 详情 works even after the listing is hidden.
-- (_full_json uses to_jsonb(l), so my_listings gets the new columns for free.)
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
      'xhs', case when d.status = 'booked' then l.xhs else '' end,
      'rules', l.rules, 'deposit', l.deposit, 'return_city', l.return_city, 'pickup_slot', l.pickup_slot, 'return_slot', l.return_slot) order by d.day)
    from listing_days d join listings l on l.id = d.listing_id
    where d.booked_by = me and d.status in ('pending','booked') and l.pass_brand not in ('epic','ikon','summit')), '[]');
end $$;
revoke execute on function my_bookings() from public, anon;
grant execute on function my_bookings() to authenticated;
create or replace function set_listing_trip(listing_id uuid, rules text[], deposit numeric, return_city text, pickup_slot text, return_slot text)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  update listings l set rules = coalesce(set_listing_trip.rules, '{}'), deposit = set_listing_trip.deposit,
         return_city = nullif(btrim(coalesce(set_listing_trip.return_city, '')), ''),
         pickup_slot = coalesce(set_listing_trip.pickup_slot, ''), return_slot = coalesce(set_listing_trip.return_slot, ''), updated_at = now()
  where l.id = set_listing_trip.listing_id and l.owner_id = me;
  if not found then raise exception '找不到这件东西'; end if;
end $$;
revoke execute on function set_listing_trip(uuid, text[], numeric, text, text, text) from public, anon;
grant execute on function set_listing_trip(uuid, text[], numeric, text, text, text) to authenticated;
notify pgrst, 'reload schema';
commit;
