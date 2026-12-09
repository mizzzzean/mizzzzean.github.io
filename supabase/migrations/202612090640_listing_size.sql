-- 尺码（选填）：listings.size，比如 "155"、"M"、"26.5"。只加东西，不改已有的列和函数。
-- Optional free-text size on listings (e.g. "155", "M", "26.5"). Additive only.
--
-- What it does:
--   1. listings.size text (nullable, at most 20 characters).
--   2. public_listings / guest_listings: the same columns as today (from 202612090324_gear_migration.sql) plus
--      `size` at the end. `create or replace view` keeps grants and only appends a column; if the live view's
--      columns differ from that file, Postgres refuses and nothing changes (the whole file is one transaction).
--   3. set_listing_size(listing_id, size): the listing's owner sets or clears its size. Separate function, so
--      create_listing / update_listing are not touched.
-- Page behaviour: the size field appears only when public_listings has a `size` column; before this runs the
-- page looks and works exactly as today.
-- Undo: fix forward with a new migration (drop the function, recreate both views without `size`, drop the column).

begin;

alter table listings add column if not exists size text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'listings_size_len') then
    alter table listings add constraint listings_size_len check (size is null or char_length(size) <= 20);
  end if;
end $$;

create or replace view public_listings as   -- 没有联系方式：对方同意预约后，才在 my_bookings 里给
select l.id, l.pass_brand, l.pass_product, l.gender, l.resorts, l.city, l.nickname,
       l.price, l.price_weekend, l.currency, l.notes, l.notes_weekend,
       l.created_at, l.updated_at,
       coalesce((select array_agg(d.day order by d.day) from listing_days d
                 where d.listing_id = l.id and d.status = 'available'
                   and d.day >= current_date - 1), '{}') as available_days,
       coalesce(l.owner_id = auth.uid(), false) as is_mine, l.pinned, l.vibe, l.size
from listings l
where l.status = 'active';

create or replace view guest_listings as
select l.id, l.pass_brand, l.pass_product, l.gender, l.created_at, l.updated_at, l.pinned, l.vibe, l.size
from listings l
where l.status = 'active'
  and exists (select 1 from listing_days d where d.listing_id = l.id and d.status = 'available' and d.day >= current_date - 1);

-- Same grants as before (create or replace keeps them; repeated here so the file is self-contained).
revoke all on public_listings from anon, authenticated;
grant select on public_listings to authenticated;
revoke all on guest_listings from anon, authenticated;
grant select on guest_listings to anon, authenticated;

create or replace function set_listing_size(listing_id uuid, size text) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me(); v text := nullif(btrim(coalesce(size, '')), '');
begin
  if v is not null and char_length(v) > 20 then raise exception '尺码太长了'; end if;
  update listings l set size = v, updated_at = now()
  where l.id = set_listing_size.listing_id and l.owner_id = me;
  if not found then raise exception '找不到这件东西'; end if;
end $$;

revoke execute on function set_listing_size(uuid, text) from public, anon;
grant execute on function set_listing_size(uuid, text) to authenticated;

commit;

notify pgrst, 'reload schema';
