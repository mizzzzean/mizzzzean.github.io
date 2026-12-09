-- reconstructed from claude/schema-transfer 04576ca3624b17e16f7e02bf97f707a0d5d3a89b (mig.sql, "weekend price migration"); live database may differ
-- Historical file: already run on the live database. Do not run it again there.

alter table listings add column if not exists price_weekend numeric(8,2) check (price_weekend is null or (price_weekend >= 0 and price_weekend < 100000));

drop view if exists public_listings;
create view public_listings as   -- 没有联系方式：对方同意预约后，才在 my_bookings 里给
select l.id, l.pass_brand, l.pass_product, l.gender, l.resorts, l.city, l.nickname,
       l.price, l.price_weekend, l.currency, l.notes,
       l.created_at, l.updated_at,
       coalesce((select array_agg(d.day order by d.day) from listing_days d
                 where d.listing_id = l.id and d.status = 'available'
                   and d.day >= current_date - 1), '{}') as available_days,
       coalesce(l.owner_id = auth.uid(), false) as is_mine, l.pinned
from listings l
where l.status = 'active';

revoke all on public_listings from anon, authenticated;   -- Supabase 会自动给新表/视图全部权限，先收回，只留“看”
grant select on public_listings to authenticated;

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
    'price_weekend', p->>'price_weekend',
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
                       price, price_weekend, currency, notes, owner_id, created_by)
  values (c->>'pass_brand', c->>'pass_product', c->>'gender',
          array(select jsonb_array_elements_text(c->'resorts')),
          c->>'city', c->>'nickname', c->>'wechat', c->>'instagram', c->>'xhs',
          _num(c->>'price'), _num(c->>'price_weekend'), c->>'currency', c->>'notes', owner, by_who)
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
    instagram = c->>'instagram', xhs = c->>'xhs', price = _num(c->>'price'), price_weekend = _num(c->>'price_weekend'),
    currency = c->>'currency', notes = c->>'notes', updated_at = now()
  where id = lid;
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
    where d.booked_by = me and d.status in ('pending','booked')), '[]');
end $$;

update listings set price_weekend = 40, notes = btrim(replace(notes, '周一到周五 $35，周六日 $40。', '')) where pinned and price = 35;

notify pgrst, 'reload schema';

select nickname, price, price_weekend, notes from listings order by created_at;