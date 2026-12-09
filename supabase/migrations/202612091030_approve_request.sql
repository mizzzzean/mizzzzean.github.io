-- 一次同意 / 拒绝整个预约（对方一次选的几天），不用一天一天点。
-- Accept or decline a whole request (all the days a renter asked for in one go) with one tap.
-- Written by helper 2 on puppy/security, 2026-12-09. Migration written, not applied; tested on local Postgres
-- with Supabase stubs only, untested against the real schema.
--
-- What it does:
--   approve_request(request_id): the owner accepts every still-pending day of that request; the renter gets one
--     email listing the days. Returns {days: n}.
--   decline_request(request_id): the owner declines every still-pending day; the days open again and people with
--     a matching alert hear about it (same as declining one day today). No email to the renter, as today.
--   Both refuse a request that has expired, was cancelled, or is not on the caller's item.
--   approve_booking / cancel_booking (one day) stay as they are; the page falls back to them before this runs.
-- Run order: after 202612091020_booking_holds.sql (needs listing_days.request_id).
-- If skipped: owners keep one Accept / Decline button per day, as today.
-- Undo: drop function approve_request(uuid); drop function decline_request(uuid);

begin;

create or replace function approve_request(request_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := _me(); n int; to_mail text; to_uid uuid; lid uuid; day_list text; prod text;
begin
  perform _expire_holds();
  with u as (
    update listing_days d set status = 'booked', expires_at = null
     where d.request_id = approve_request.request_id and d.status = 'pending'
       and exists (select 1 from listings l where l.id = d.listing_id and l.owner_id = me)
    returning d.day, d.booker_email, d.booked_by, d.listing_id)
  select count(*), (array_agg(booker_email))[1], (array_agg(booked_by))[1], (array_agg(listing_id))[1],
         string_agg(to_char(day, 'MM/DD'), '、' order by day)
    into n, to_mail, to_uid, lid, day_list from u;
  if n = 0 then raise exception '这个预约已经过期或被取消了'; end if;
  select _item_name(pass_brand, pass_product) into prod from listings where id = lid;
  if coalesce(to_mail, '') <> '' then
    perform _queue_mail(to_uid, to_mail,
      '你的预约已确认：' || day_list,
      '对方同意了你 ' || day_list || ' 的 ' || prod || ' 预约。' || E'\n打开 beforeitmelts，在「我的预约」里可以看到对方的联系方式。');
  end if;
  return jsonb_build_object('days', n);
end $$;

create or replace function decline_request(request_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := _me(); n int; lid uuid;
begin
  perform _expire_holds();
  with u as (
    update listing_days d set status = 'available', booked_by = null, booker_email = '', booked_at = null, note = '',
                              expires_at = null, request_id = null
     where d.request_id = decline_request.request_id and d.status = 'pending'
       and exists (select 1 from listings l where l.id = d.listing_id and l.owner_id = me)
    returning d.listing_id)
  select count(*), (array_agg(listing_id))[1] into n, lid from u;
  if n = 0 then raise exception '这个预约已经过期或被取消了'; end if;
  perform _notify_alerts(lid);
  return jsonb_build_object('days', n);
end $$;

revoke execute on function approve_request(uuid) from public, anon;
revoke execute on function decline_request(uuid) from public, anon;
grant execute on function approve_request(uuid) to authenticated;
grant execute on function decline_request(uuid) to authenticated;

commit;

notify pgrst, 'reload schema';
