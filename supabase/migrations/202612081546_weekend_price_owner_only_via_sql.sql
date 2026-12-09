-- reconstructed from claude/schema-transfer 02df684aeac636c591e7a7c280a405ad2bf3daeb (mig.sql, "weekend price: owner-only via SQL"); live database may differ
-- Historical file: already run on the live database. Do not run it again there.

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

update listings set price_weekend = null where not pinned;

notify pgrst, 'reload schema';

select nickname, gender, price, price_weekend, pinned from listings order by created_at;