-- 后台代发 / 编辑雪具时也能存尺码。Admin can set a listing's size (post-for-someone and admin edit).
-- Written by helper 3 on puppy/dev, 2026-12-09. Not applied; tested on local Postgres (PGlite) with Supabase stubs.
--
-- What it does: one function, admin_set_listing_size(pw, listing_id, size). It checks the admin the same way
-- every admin_* function does (_check_admin), then sets or clears listings.size (at most 20 characters).
-- Needs: S4 (202612090640_listing_size.sql, the size column). Changes no table, view or existing function.
-- Page behaviour: until this runs, the admin form still shows the size field; the listing saves and the size
-- is skipped quietly (the page treats "function not found" as "not installed").
-- Undo: drop function admin_set_listing_size(text, uuid, text);

begin;

create or replace function admin_set_listing_size(pw text, listing_id uuid, size text) returns void
language plpgsql security definer set search_path = public as $$
declare v text := nullif(btrim(coalesce(size, '')), '');
begin
  perform _check_admin(pw);
  if v is not null and char_length(v) > 20 then raise exception '尺码太长了'; end if;
  update listings l set size = v, updated_at = now() where l.id = admin_set_listing_size.listing_id;
  if not found then raise exception '找不到这件东西'; end if;
end $$;

revoke execute on function admin_set_listing_size(text, uuid, text) from public, anon;
grant execute on function admin_set_listing_size(text, uuid, text) to authenticated;

commit;
