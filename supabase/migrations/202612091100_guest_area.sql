-- Guest area (optional): visitors who are not signed in also get the rough area of each listing,
-- the first 3 digits of a ZIP written in the listing's city ('Denver 80202' → '802'), so the
-- landing search can group listings by distance for them too. Never the city, the full ZIP, the
-- name, the price, the dates or the contacts. Listings without a 5-digit ZIP get null.
-- The page works the same without this file (it checks for the column and falls back).
-- Additive and safe to re-run: the view is the one from 202612091020_booking_holds.sql with one
-- column added at the end.

create or replace view guest_listings as
select l.id, l.pass_brand, l.pass_product, l.gender, l.created_at, l.updated_at, l.pinned, l.vibe, l.size,
       substring(l.city from '(?:^|[^0-9])([0-9]{3})[0-9]{2}(?:-[0-9]{4})?(?:[^0-9]|$)') as area
from listings l
where l.status = 'active' and l.pass_brand not in ('epic','ikon','summit')
  and exists (select 1 from listing_days d where d.listing_id = l.id
              and (d.status = 'available' or (d.status = 'pending' and d.expires_at < now()))
              and d.day >= current_date - 1);

revoke all on guest_listings from anon, authenticated;
grant select on guest_listings to anon, authenticated;

notify pgrst, 'reload schema';
