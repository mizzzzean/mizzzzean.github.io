-- Ski passes retired, 「其他物品」 kept: 202612091010_retire_pass_items.sql (+ view filters in 202612091020).
-- Tested on local Postgres with Supabase stubs, not on her database.

-- The README Check (S7) on a database where the migration ran: 0 pass items shown, other listings all shown.
select tests.ok((select (select count(*) from public_listings where pass_brand in ('epic','ikon','summit'))
                      + (select count(*) from guest_listings where pass_brand in ('epic','ikon','summit'))
                      + (select count(*) from listings where pass_brand in ('epic','ikon','summit') and status = 'active')) = 0,
                'README check: no pass items shown');

select set_config('t.u1', tests.new_user('owner@example.test')::text, true);
select set_config('t.u2', tests.new_user('rider@example.test')::text, true);

-- An old pass listing that is somehow still active, with an open day, a pending request and a pass alert.
insert into listings(pass_brand, pass_product, nickname, wechat, status, owner_id)
  values ('ikon', 'Ikon Base', 'Old', 'old_wx', 'active', current_setting('t.u1')::uuid)
  returning set_config('t.p', id::text, true);
insert into listing_days(listing_id, day, status) values (current_setting('t.p')::uuid, current_date + 2, 'available');
insert into listing_days(listing_id, day, status, booked_by, expires_at)
  values (current_setting('t.p')::uuid, current_date + 3, 'pending', current_setting('t.u2')::uuid, now() + interval '1 day');
insert into alerts(user_id, pass_product, day) values (current_setting('t.u2')::uuid, 'ikon', current_date + 2);

select tests.as_user(current_setting('t.u2')::uuid);
select tests.ok((select count(*) from public_listings where pass_brand in ('epic','ikon','summit')) = 0, 'public_listings returns no pass');
select tests.ok(not exists (select 1 from jsonb_array_elements(my_bookings()) b where b->>'pass_brand' = 'ikon'), 'my_bookings returns no pass booking');
select tests.ok(not exists (select 1 from jsonb_array_elements(my_alerts()) a where a->>'pass_product' = 'ikon'), 'my_alerts returns no pass alert');
select tests.throws($$select book_days(current_setting('t.p')::uuid, array[current_date + 2], '')$$, '找不到这件东西', 'a pass cannot be booked');
select tests.throws($$select add_alert('ikon', current_date + 2)$$, '请选物品类型', 'a pass alert cannot be added');
select tests.as_anon();
select tests.ok((select count(*) from guest_listings where pass_brand in ('epic','ikon','summit')) = 0, 'guest_listings returns no pass');

select tests.as_user(current_setting('t.u1')::uuid);
select tests.ok(not exists (select 1 from jsonb_array_elements(my_listings()) l where l->>'pass_brand' = 'ikon'), 'my_listings returns no pass');
select tests.throws($$select set_listing_status(current_setting('t.p')::uuid, 'active')$$, '雪卡已经不能出租了', 'a pass cannot be shown again');
select tests.throws($$select create_listing('{"pass_brand":"ikon","nickname":"X","wechat":"x"}'::jsonb, '[]'::jsonb, '')$$, '请选物品类型', 'a new pass cannot be listed');

-- 「其他物品」: the name the user typed and the description are saved and shown, untouched.
select set_config('t.x', create_listing('{"pass_brand":"other","pass_product":"护膝","notes":"M 码，几乎全新","nickname":"U1","wechat":"u1_wx"}'::jsonb,
  jsonb_build_array(jsonb_build_object('day', current_date + 4)), '')::text, true);
select tests.ok(exists (select 1 from jsonb_array_elements(my_listings()) l
                        where l->>'id' = current_setting('t.x') and l->>'pass_brand' = 'other' and l->>'pass_product' = '护膝' and l->>'notes' = 'M 码，几乎全新'),
                'an other listing keeps its typed name and description in my_listings');
select tests.as_user(current_setting('t.u2')::uuid);
select tests.ok(exists (select 1 from public_listings where id = current_setting('t.x')::uuid and pass_product = '护膝' and notes = 'M 码，几乎全新'),
                'an other listing shows to riders with its name and description');
select tests.throws($$select create_listing('{"pass_brand":"other","nickname":"X","wechat":"x"}'::jsonb, '[]'::jsonb, '')$$, '请写一下是什么东西', 'other still needs a typed name');

-- Admin list leaves passes out too; the row itself is still in the table (nothing deleted).
select tests.as_owner();
insert into admins(user_id) values (current_setting('t.u1')::uuid);
select tests.as_user(current_setting('t.u1')::uuid);
select tests.ok(not exists (select 1 from jsonb_array_elements(admin_list(null)) l where l->>'pass_brand' = 'ikon'), 'admin_list returns no pass');
select tests.throws($$select admin_set_status(null, current_setting('t.p')::uuid, 'active')$$, '雪卡已经不能出租了', 'admin cannot show a pass again');
select tests.as_owner();
select tests.ok(exists (select 1 from listings where id = current_setting('t.p')::uuid), 'the pass row is kept');
