-- reconstructed from claude/schema-transfer d3755cfeced766e9b50fa77668e99034865e3091 (mig.sql, "gear migration"); live database may differ
-- Historical file: already run on the live database. Do not run it again there.

alter table listings drop constraint if exists listings_pass_brand_check;
alter table listings add constraint listings_pass_brand_check check (pass_brand in ('ski','snowboard','helmet','goggles','poles','boots','pants','other','epic','ikon','summit'));

alter table listings add column if not exists vibe text not null default '' check (vibe in ('','i','e'));

drop view if exists public_listings;
create view public_listings as   -- 没有联系方式：对方同意预约后，才在 my_bookings 里给
select l.id, l.pass_brand, l.pass_product, l.gender, l.resorts, l.city, l.nickname,
       l.price, l.price_weekend, l.currency, l.notes, l.notes_weekend,
       l.created_at, l.updated_at,
       coalesce((select array_agg(d.day order by d.day) from listing_days d
                 where d.listing_id = l.id and d.status = 'available'
                   and d.day >= current_date - 1), '{}') as available_days,
       coalesce(l.owner_id = auth.uid(), false) as is_mine, l.pinned, l.vibe
from listings l
where l.status = 'active';

revoke all on public_listings from anon, authenticated;   -- Supabase 会自动给新表/视图全部权限，先收回，只留“看”
grant select on public_listings to authenticated;

drop view if exists guest_listings;
create view guest_listings as
select l.id, l.pass_brand, l.pass_product, l.gender, l.created_at, l.updated_at, l.pinned, l.vibe
from listings l
where l.status = 'active'
  and exists (select 1 from listing_days d where d.listing_id = l.id and d.status = 'available' and d.day >= current_date - 1);

revoke all on guest_listings from anon, authenticated;
grant select on guest_listings to anon, authenticated;

create or replace function _item_name(brand text, product text) returns text
language sql immutable as $$
  select case brand when 'ski' then '双板' when 'snowboard' then '单板' when 'helmet' then '头盔' when 'goggles' then '雪镜'
    when 'poles' then '雪杖' when 'boots' then '雪鞋' when 'pants' then '雪裤'
    else coalesce(nullif(product, ''), '雪具') end
$$;

create or replace function _clean(p jsonb) returns jsonb
language plpgsql immutable as $$
declare r jsonb;
begin
  r := jsonb_build_object(
    'pass_brand',   lower(trim(coalesce(p->>'pass_brand', ''))),
    'pass_product', left(trim(coalesce(p->>'pass_product', '')), 40),
    'gender',       lower(trim(coalesce(p->>'gender', ''))),
    'vibe',         case when lower(trim(coalesce(p->>'vibe', ''))) in ('i', 'e') then lower(trim(p->>'vibe')) else '' end,
    'resorts',      coalesce(p->'resorts', '[]'::jsonb),
    'city',         left(trim(coalesce(p->>'city', '')), 60),
    'nickname',     left(trim(coalesce(p->>'nickname', '')), 30),
    'wechat',       left(trim(coalesce(p->>'wechat', '')), 60),
    'instagram',    left(trim(coalesce(p->>'instagram', '')), 60),
    'xhs',          left(trim(coalesce(p->>'xhs', '')), 60),
    'price',        p->>'price',
    'currency',     coalesce(nullif(p->>'currency', ''), 'USD'),
    'notes',        left(trim(coalesce(p->>'notes', '')), 500)
  );
  if jsonb_typeof(r->'resorts') <> 'array' or jsonb_array_length(r->'resorts') > 80 then
    raise exception '雪场选择有误';
  end if;
  if r->>'pass_brand' not in ('ski','snowboard','helmet','goggles','poles','boots','pants','other') then raise exception '请选物品类型'; end if;
  if r->>'pass_brand' = 'other' and r->>'pass_product' = '' then raise exception '请写一下是什么东西'; end if;
  if r->>'gender' not in ('', 'm', 'f') then raise exception '请选男款、女款或通用'; end if;
  if r->>'nickname' = '' then raise exception '请填写称呼'; end if;
  if r->>'wechat' = '' and r->>'instagram' = '' and r->>'xhs' = '' then
    raise exception '微信、Instagram、小红书至少填一个';
  end if;
  return r;
end $$;

create or replace function _insert_listing(c jsonb, owner uuid, by_who text) returns uuid
language plpgsql security definer set search_path = public as $$
declare lid uuid;
begin
  insert into listings(pass_brand, pass_product, gender, vibe, resorts, city, nickname, wechat, instagram, xhs,
                       price, currency, notes, owner_id, created_by)
  values (c->>'pass_brand', c->>'pass_product', c->>'gender', c->>'vibe',
          array(select jsonb_array_elements_text(c->'resorts')),
          c->>'city', c->>'nickname', c->>'wechat', c->>'instagram', c->>'xhs',
          _num(c->>'price'), c->>'currency', c->>'notes', owner, by_who)
  returning id into lid;
  return lid;
end $$;

create or replace function _update_listing(lid uuid, c jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  update listings set
    pass_brand = c->>'pass_brand', pass_product = c->>'pass_product', gender = c->>'gender', vibe = c->>'vibe',
    resorts = array(select jsonb_array_elements_text(c->'resorts')),
    city = c->>'city', nickname = c->>'nickname', wechat = c->>'wechat',
    instagram = c->>'instagram', xhs = c->>'xhs', price = _num(c->>'price'),
    currency = c->>'currency', notes = c->>'notes', updated_at = now()
  where id = lid;
end $$;

create or replace function book_days(listing_id uuid, days date[], note text default '')
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := _me(); l listings; n int; my_email text; owner_email text; day_list text;
begin
  if days is null or coalesce(array_length(days, 1), 0) = 0 then raise exception '请先选日期'; end if;
  if array_length(days, 1) > 31 then raise exception '一次最多预约 31 天'; end if;
  select * into l from listings where id = listing_id and status = 'active';
  if l.id is null then raise exception '找不到这件东西'; end if;
  if l.owner_id = me then raise exception '不能预约自己的东西'; end if;
  select count(*) into n from listing_days d where d.booked_by = me and d.status in ('pending','booked') and d.day >= current_date;
  if n + array_length(days, 1) > 60 then raise exception '你预约的天数太多了，先取消一些再约'; end if;
  select email into my_email from auth.users where id = me;
  update listing_days d set status = 'pending', booked_by = me, booker_email = coalesce(my_email, ''),
         note = left(trim(coalesce(book_days.note, '')), 200), booked_at = now()
   where d.listing_id = book_days.listing_id and d.day = any(days) and d.status = 'available' and d.day >= current_date - 1;
  get diagnostics n = row_count;
  if n <> (select count(distinct x) from unnest(days) x) then raise exception '有的日期刚被别人约走了，请刷新再选'; end if;
  if l.owner_id is not null then
    select email into owner_email from auth.users where id = l.owner_id;
    select string_agg(to_char(x, 'MM/DD'), '、' order by x) into day_list from (select distinct unnest(days) x) t;
    if owner_email is not null then
      perform _queue_mail(l.owner_id, owner_email,
        '有人想预约你的雪具，等你同意：' || day_list,
        coalesce(my_email, '有人') || ' 想预约你的 ' || _item_name(l.pass_brand, l.pass_product) || '，日期：' || day_list || '。'
        || case when trim(coalesce(book_days.note, '')) <> '' then E'\n留言：' || left(trim(book_days.note), 200) else '' end
        || E'\n你同意了才算数。打开 beforeitmelts，点右上角头像，在「我的雪具」里点同意或拒绝。');
    end if;
  end if;
end $$;

create or replace function approve_booking(listing_id uuid, day date) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me(); to_mail text; to_uid uuid; prod text;
begin
  update listing_days d set status = 'booked'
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

create or replace function add_alert(pass_product text, day date, gender text default '') returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  if day is null or day < current_date then raise exception '请选明天或以后的日期'; end if;
  if coalesce(add_alert.pass_product, '') not in ('ski','snowboard','helmet','goggles','poles','boots','pants','other') then raise exception '请选物品类型'; end if;
  if coalesce(add_alert.gender, '') not in ('', 'm', 'f') then raise exception '请选男款、女款或都行'; end if;
  if (select count(*) from alerts where user_id = me and alerts.day >= current_date) >= 20 then raise exception '提醒太多了，先删掉几个'; end if;
  insert into alerts(user_id, pass_product, gender, day) values (me, left(coalesce(add_alert.pass_product, ''), 40), add_alert.gender, add_alert.day);
exception when unique_violation then raise exception '这个提醒已经有了';
end $$;

create or replace function _notify_alerts(lid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r record; m text;
begin
  for r in
    update alerts a set notified_at = now()
      from listings l
     where l.id = lid and l.status = 'active' and a.notified_at is null and a.day >= current_date - 1
       and a.pass_product = l.pass_brand
       and (a.gender = '' or l.gender = '' or a.gender = l.gender)
       and a.user_id is distinct from l.owner_id
       and exists (select 1 from listing_days d where d.listing_id = lid and d.day = a.day and d.status = 'available')
    returning a.user_id, a.day, _item_name(l.pass_brand, l.pass_product) || case l.gender when 'm' then '（男款）' when 'f' then '（女款）' else '' end as prod
  loop
    select email into m from auth.users where id = r.user_id;
    perform _queue_mail(r.user_id, m, to_char(r.day, 'MM/DD') || ' 有货了',
      '你设了提醒的 ' || to_char(r.day, 'MM/DD') || ' 现在有 ' || r.prod || ' 可以约。' || E'\n打开 beforeitmelts 看看。');
  end loop;
end $$;

create or replace function update_listing(listing_id uuid, listing jsonb, days jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  if not exists (select 1 from listings where id = listing_id and owner_id = me) then raise exception '找不到这件东西'; end if;
  perform _update_listing(listing_id, _clean(listing));
  perform _set_days(listing_id, days);
end $$;

create or replace function set_listing_status(listing_id uuid, new_status text) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  if new_status not in ('active','hidden') then raise exception '状态有误'; end if;
  update listings set status = new_status, updated_at = now() where id = listing_id and owner_id = me;
  if not found then raise exception '找不到这件东西'; end if;
end $$;

create or replace function delete_listing(listing_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  delete from listings where id = listing_id and owner_id = me;
  if not found then raise exception '找不到这件东西'; end if;
end $$;

create or replace function report_listing(listing_id uuid, reason text) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me(); l listings;
begin
  if btrim(coalesce(reason, '')) = '' then raise exception '写一句原因吧'; end if;
  if (select count(*) from reports where reporter_id = me and created_at > now() - interval '1 day') >= 10 then raise exception '今天举报太多了，明天再来吧'; end if;
  select * into l from listings where id = report_listing.listing_id;
  if l.id is null then raise exception '找不到这件东西'; end if;
  insert into reports(reporter_id, listing_id, pass_product, nickname, reason)
  values (me, l.id, coalesce(l.pass_product, ''), coalesce(l.nickname, ''), left(btrim(reason), 300));
  delete from reports where created_at < now() - interval '1 year';
end $$;

-- 把现有的雪卡从页面上收起来（不删除）；原来的状态记在 listings_pass_backup 里，想恢复时照着改回去
create table if not exists listings_pass_backup (id uuid primary key, status text not null, saved_at timestamptz not null default now());
alter table listings_pass_backup enable row level security;
revoke all on listings_pass_backup from anon, authenticated;
insert into listings_pass_backup(id, status) select id, status from listings where pass_brand in ('epic','ikon','summit') on conflict (id) do nothing;
update listings set status = 'hidden' where pass_brand in ('epic','ikon','summit') and status <> 'hidden';

notify pgrst, 'reload schema';

select (select count(*) from listings_pass_backup) as backed_up, (select count(*) from listings where status = 'active') as still_active, (select count(*) from listings) as total;