-- 规格（选填迁移）：每种雪具自己的几项规格（单板长度、固定器尺码……）和「其他物品」的物品头像。只加东西。
-- Optional per-type specs on listings (board length, binding size, DIN, …) and an item icon for 其他物品. Additive only.
-- Written by helper 3 on puppy/dev, 2026-12-09. Not applied; tested on local Postgres (PGlite) with Supabase stubs.
--
-- What it does:
--   1. listings.specs jsonb (default {}) and listings.item_icon text (null, or a short key like 'helmet').
--   2. _clean_specs(kind, specs): keeps only the keys allowed for that kind; every value a number or a short
--      string (≤ 20 characters); at most 8 keys. Unknown keys or long values are refused with a clear message.
--      kind = pass_brand, except 其他物品 with the boots / helmet / gloves icon, which use those kinds.
--   3. set_listing_specs(listing_id, specs, item_icon): the owner sets them (called right after create/update,
--      like set_listing_size and set_listing_trip, so create_listing / update_listing are not touched).
--      admin_set_listing_specs(pw, listing_id, specs, item_icon): the same for the admin page.
--   4. listing_specs(ids uuid[]): specs and item_icon for active listings (and the caller's own), for the find
--      list, booking and 我的租赁. Signed-out visitors may call it (specs are not private).
--   No view is changed, so it does not depend on whether S4 / S12 have run. my_listings and admin_list already
--   return every column, so they include specs once the columns exist.
-- Page behaviour: before this runs, the post form keeps today's fields and no specs are shown; nothing breaks.
-- Undo: drop the four functions and _clean_specs, then drop the two columns.

begin;

alter table listings add column if not exists specs jsonb not null default '{}'::jsonb;
alter table listings add column if not exists item_icon text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'listings_specs_shape') then
    alter table listings add constraint listings_specs_shape check (jsonb_typeof(specs) = 'object');
    alter table listings add constraint listings_item_icon_key check (item_icon is null or item_icon ~ '^[a-z0-9_-]{1,30}$');
  end if;
end $$;

create or replace function _spec_kind(brand text, icon text) returns text
language sql immutable as $$
  select case when brand = 'other' and icon in ('boots', 'helmet', 'gloves') then icon else coalesce(brand, '') end
$$;

create or replace function _clean_specs(kind text, s jsonb) returns jsonb
language plpgsql immutable as $$
declare allowed text[]; k text; v jsonb; out jsonb := '{}'::jsonb;
begin
  if s is null or s = 'null'::jsonb then return '{}'::jsonb; end if;
  if jsonb_typeof(s) <> 'object' then raise exception '规格格式不对'; end if;
  allowed := case kind
    when 'snowboard' then array['len', 'bind', 'stance', 'angF', 'angB', 'foot']
    when 'ski'       then array['len', 'din', 'bsl']
    when 'pants'     then array['size', 'fit']
    else                  array['size'] end;
  for k, v in select * from jsonb_each(s) loop
    if not k = any(allowed) then raise exception '这种雪具没有「%」这一项', k; end if;
    if jsonb_typeof(v) = 'null' or (jsonb_typeof(v) = 'string' and btrim(v #>> '{}') = '') then continue; end if;
    if jsonb_typeof(v) not in ('string', 'number') or char_length(v #>> '{}') > 20 then raise exception '规格「%」写得太长了', k; end if;
    out := out || jsonb_build_object(k, case when jsonb_typeof(v) = 'string' then to_jsonb(btrim(v #>> '{}')) else v end);
  end loop;
  if (select count(*) from jsonb_object_keys(out)) > 8 then raise exception '规格太多了'; end if;
  return out;
end $$;

create or replace function _set_specs(lid uuid, sp jsonb, icon text) returns void
language plpgsql security definer set search_path = public as $$
declare b text; ic text := nullif(btrim(coalesce(icon, '')), '');
begin
  select pass_brand into b from listings where id = lid;
  if b is null then raise exception '找不到这件东西'; end if;
  if b <> 'other' then ic := null; end if;
  if ic is not null and ic !~ '^[a-z0-9_-]{1,30}$' then raise exception '物品头像不对'; end if;
  update listings set specs = _clean_specs(_spec_kind(b, ic), sp), item_icon = ic, updated_at = now() where id = lid;
end $$;

create or replace function set_listing_specs(listing_id uuid, specs jsonb, item_icon text default null) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  if not exists (select 1 from listings l where l.id = set_listing_specs.listing_id and l.owner_id = me) then raise exception '找不到这件东西'; end if;
  perform _set_specs(set_listing_specs.listing_id, set_listing_specs.specs, set_listing_specs.item_icon);
end $$;

create or replace function admin_set_listing_specs(pw text, listing_id uuid, specs jsonb, item_icon text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform _check_admin(pw);
  perform _set_specs(admin_set_listing_specs.listing_id, admin_set_listing_specs.specs, admin_set_listing_specs.item_icon);
end $$;

create or replace function listing_specs(ids uuid[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'specs', l.specs, 'item_icon', l.item_icon)), '[]'::jsonb)
  from listings l
  where l.id = any(ids[1:500]) and (l.status = 'active' or l.owner_id = auth.uid())
$$;

revoke execute on function _spec_kind(text, text), _clean_specs(text, jsonb), _set_specs(uuid, jsonb, text) from public, anon, authenticated;
revoke execute on function set_listing_specs(uuid, jsonb, text), admin_set_listing_specs(text, uuid, jsonb, text), listing_specs(uuid[]) from public, anon;
grant execute on function set_listing_specs(uuid, jsonb, text), admin_set_listing_specs(text, uuid, jsonb, text) to authenticated;
grant execute on function listing_specs(uuid[]) to anon, authenticated;

commit;
