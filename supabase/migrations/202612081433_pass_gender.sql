-- reconstructed from claude/schema-transfer 4e366f52c6352b15f1b7fe3da3b5b5a12d0da5dc (mig.sql, "Migration: pass gender"); live database may differ
-- Historical file: already run on the live database. Do not run it again there.

alter table listings add column if not exists gender text not null default '' check (gender in ('','m','f'));

drop view if exists public_listings;
create view public_listings as   -- 没有联系方式：对方同意预约后，才在 my_bookings 里给
select l.id, l.pass_brand, l.pass_product, l.gender, l.resorts, l.city, l.nickname,
       l.price, l.currency, l.notes,
       l.created_at, l.updated_at,
       coalesce((select array_agg(d.day order by d.day) from listing_days d
                 where d.listing_id = l.id and d.status = 'available'
                   and d.day >= current_date - 1), '{}') as available_days,
       coalesce(l.owner_id = auth.uid(), false) as is_mine, l.pinned
from listings l
where l.status = 'active';

revoke all on public_listings from anon, authenticated;   -- Supabase 会自动给新表/视图全部权限，先收回，只留“看”
grant select on public_listings to authenticated;

drop view if exists guest_listings;
create view guest_listings as
select l.id, l.pass_brand, l.pass_product, l.gender, l.created_at, l.updated_at, l.pinned
from listings l
where l.status = 'active'
  and exists (select 1 from listing_days d where d.listing_id = l.id and d.status = 'available' and d.day >= current_date - 1);

revoke all on guest_listings from anon, authenticated;
grant select on guest_listings to anon, authenticated;

create or replace function _clean(p jsonb) returns jsonb
language plpgsql immutable as $$
declare r jsonb;
begin
  r := jsonb_build_object(
    'pass_brand',   lower(trim(coalesce(p->>'pass_brand', ''))),
    'pass_product', left(trim(coalesce(p->>'pass_product', '')), 40),
    'gender',       lower(trim(coalesce(p->>'gender', ''))),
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
  if r->>'gender' not in ('m', 'f') then raise exception '请选男卡或女卡'; end if;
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
  insert into listings(pass_brand, pass_product, gender, resorts, city, nickname, wechat, instagram, xhs,
                       price, currency, notes, owner_id, created_by)
  values (c->>'pass_brand', c->>'pass_product', c->>'gender',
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
    pass_brand = c->>'pass_brand', pass_product = c->>'pass_product', gender = c->>'gender',
    resorts = array(select jsonb_array_elements_text(c->'resorts')),
    city = c->>'city', nickname = c->>'nickname', wechat = c->>'wechat',
    instagram = c->>'instagram', xhs = c->>'xhs', price = _num(c->>'price'),
    currency = c->>'currency', notes = c->>'notes', updated_at = now()
  where id = lid;
end $$;

create or replace function my_bookings() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  return coalesce((select jsonb_agg(jsonb_build_object(
      'listing_id', l.id, 'day', d.day, 'status', d.status, 'note', d.note, 'pass_brand', l.pass_brand, 'pass_product', l.pass_product, 'gender', l.gender,
      'nickname', l.nickname, 'city', l.city, 'price', l.price, 'currency', l.currency,
      'wechat', case when d.status = 'booked' then l.wechat else '' end,
      'instagram', case when d.status = 'booked' then l.instagram else '' end,
      'xhs', case when d.status = 'booked' then l.xhs else '' end) order by d.day)
    from listing_days d join listings l on l.id = d.listing_id
    where d.booked_by = me and d.status in ('pending','booked')), '[]');
end $$;

alter table alerts add column if not exists gender text not null default '' check (gender in ('','m','f'));
alter table alerts drop constraint if exists alerts_user_id_pass_product_day_key;
create unique index if not exists alerts_user_product_gender_day on alerts(user_id, pass_product, gender, day);

create or replace function my_alerts() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_agg(jsonb_build_object('id', id, 'pass_product', pass_product, 'gender', gender, 'day', day, 'notified', notified_at is not null) order by day)
                   from alerts where user_id = _me() and day >= current_date - 1), '[]'::jsonb)
$$;

drop function if exists add_alert(text, date);
create or replace function add_alert(pass_product text, day date, gender text default '') returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  if day is null or day < current_date then raise exception '请选明天或以后的日期'; end if;
  if coalesce(add_alert.pass_product, '') not in ('ikon', 'epic', 'summit') then raise exception '请选 Ikon、Epic 或 SQ'; end if;
  if coalesce(add_alert.gender, '') not in ('m', 'f') then raise exception '请选男卡或女卡'; end if;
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
    returning a.user_id, a.day, coalesce(nullif(l.pass_product, ''), l.pass_brand) || case l.gender when 'm' then '（男卡）' when 'f' then '（女卡）' else '' end as prod
  loop
    select email into m from auth.users where id = r.user_id;
    perform _queue_mail(r.user_id, m, to_char(r.day, 'MM/DD') || ' 有卡了',
      '你设了提醒的 ' || to_char(r.day, 'MM/DD') || ' 现在有一张 ' || r.prod || ' 可以约。' || E'\n打开 beforeitmelts 看看。');
  end loop;
end $$;

revoke all on function add_alert(text, date, text) from public, anon;
grant execute on function add_alert(text, date, text) to authenticated;

update listings set gender = 'm' where nickname like '%男卡%' and gender = '';
update listings set gender = 'f' where nickname like '%女卡%' and gender = '';

notify pgrst, 'reload schema';

select nickname, gender, pass_brand, status from listings order by created_at;