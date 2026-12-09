-- reconstructed from claude/schema-transfer 198e10264a9f2c2ca1f4e3c3a3edcb67f70c6d9a (mig.sql, "weekend notes"); live database may differ
-- Historical file: already run on the live database. Do not run it again there.

alter table listings add column if not exists notes_weekend text;

drop view if exists public_listings;
create view public_listings as   -- 没有联系方式：对方同意预约后，才在 my_bookings 里给
select l.id, l.pass_brand, l.pass_product, l.gender, l.resorts, l.city, l.nickname,
       l.price, l.price_weekend, l.currency, l.notes, l.notes_weekend,
       l.created_at, l.updated_at,
       coalesce((select array_agg(d.day order by d.day) from listing_days d
                 where d.listing_id = l.id and d.status = 'available'
                   and d.day >= current_date - 1), '{}') as available_days,
       coalesce(l.owner_id = auth.uid(), false) as is_mine, l.pinned
from listings l
where l.status = 'active';

revoke all on public_listings from anon, authenticated;   -- Supabase 会自动给新表/视图全部权限，先收回，只留“看”
grant select on public_listings to authenticated;

update listings set notes = replace(notes, '押金 $10', '押金 $5'), notes_weekend = notes where pinned and notes like '押金 $10%';

notify pgrst, 'reload schema';

select gender, price, price_weekend, notes, notes_weekend from listings order by created_at;