-- 202612121000_book_days_consecutive.sql（选用 / optional）
-- 让服务器也检查「预约的日子必须连着」。网页本来就只让选连着的日子（日历遇到中间没开放的那天会拒绝），
-- 这个文件是第二道保险：就算有人绕过网页直接调用，也不能约 23 和 25 却跳过 24。
-- 依赖：先跑过 202612091020_booking_holds.sql（book_days 返回 jsonb 的那一版）。按文件名顺序跑就行。
-- 只改 book_days：在原来的检查后面多加一条「连着」的检查，别的行为完全一样。

create or replace function book_days(listing_id uuid, days date[], note text default '') returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := _me(); l listings; n int; my_email text; owner_email text; day_list text;
        rid uuid := gen_random_uuid(); exp timestamptz := now() + interval '48 hours'; send boolean;
begin
  if days is null or coalesce(array_length(days, 1), 0) = 0 then raise exception '请先选日期'; end if;
  if array_length(days, 1) > 31 then raise exception '一次最多预约 31 天'; end if;
  -- 连着的日子：去重后最早到最晚之间每一天都要在里面（23 和 25 不能跳过 24）
  if (select max(x) - min(x) + 1 from (select distinct unnest(days) x) t) <> (select count(distinct x) from unnest(days) x) then
    raise exception '要选连着的日子，中间不能断开';
  end if;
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
