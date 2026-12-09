-- Booking holds: 202612091020_booking_holds.sql (48-hour expiry, hourly limit, one owner email per renter+item per day).
-- Tested on local Postgres with Supabase stubs, not on her database.

select set_config('t.o', tests.new_user('owner@example.test')::text, true);
select set_config('t.r', tests.new_user('renter@example.test')::text, true);
select set_config('t.r2', tests.new_user('renter2@example.test')::text, true);

select tests.as_user(current_setting('t.o')::uuid);
select set_config('t.l', create_listing('{"pass_brand":"snowboard","nickname":"O","wechat":"o_wx","price":"20"}'::jsonb,
  jsonb_build_array(jsonb_build_object('day', current_date + 3), jsonb_build_object('day', current_date + 4),
                    jsonb_build_object('day', current_date + 5), jsonb_build_object('day', current_date + 6)), '')::text, true);
select set_config('t.l2', create_listing('{"pass_brand":"ski","nickname":"O","wechat":"o_wx"}'::jsonb,
  jsonb_build_array(jsonb_build_object('day', current_date + 3)), '')::text, true);

-- A request holds the days for 48 hours and says so.
select tests.as_user(current_setting('t.r')::uuid);
select set_config('t.res', book_days(current_setting('t.l')::uuid, array[current_date + 3, current_date + 4], '去 Crystal')::text, true);
select tests.ok((current_setting('t.res')::jsonb ->> 'expires_at')::timestamptz between now() + interval '47 hours' and now() + interval '49 hours',
                'book_days returns expires_at 48 hours out');
select tests.ok((select count(*) = 2 and bool_and(b ? 'expires_at' and b->>'request_id' = current_setting('t.res')::jsonb->>'request_id')
                 from jsonb_array_elements(my_bookings()) b), 'my_bookings shows expires_at and the request_id on both days');
select tests.ok((select not (current_date + 3 = any(available_days)) from public_listings where id = current_setting('t.l')::uuid),
                'a requested day is no longer open');

-- Owner email: first request emails, a second one on the same item within a day does not, another item does.
select tests.as_owner();
select tests.ok((select count(*) from email_outbox where to_email = 'owner@example.test') = 1, 'owner gets an email for the first request');
select tests.ok((select body from email_outbox where to_email = 'owner@example.test') like '%48 小时内没同意会自动取消%', 'the email says requests lapse after 48 hours');
select tests.as_user(current_setting('t.r')::uuid);
select book_days(current_setting('t.l')::uuid, array[current_date + 5], '');
select tests.as_owner();
select tests.ok((select count(*) from email_outbox where to_email = 'owner@example.test') = 1, 'same renter, same item, same day: no second email');
select tests.as_user(current_setting('t.r')::uuid);
select book_days(current_setting('t.l2')::uuid, array[current_date + 3], '');
select tests.as_owner();
select tests.ok((select count(*) from email_outbox where to_email = 'owner@example.test') = 2, 'a request for another item emails again');

-- Expiry: once expires_at has passed, the day is open again without any job running.
update listing_days set expires_at = now() - interval '1 minute' where request_id = (current_setting('t.res')::jsonb->>'request_id')::uuid;
select tests.as_user(current_setting('t.r2')::uuid);
select tests.ok((select current_date + 3 = any(available_days) from public_listings where id = current_setting('t.l')::uuid),
                'an expired hold shows as open in public_listings');
select tests.as_anon();
select tests.ok(exists (select 1 from guest_listings where id = current_setting('t.l')::uuid), 'guests see the item again');
select tests.as_user(current_setting('t.r2')::uuid);
select book_days(current_setting('t.l')::uuid, array[current_date + 3], '');
select tests.as_owner();
select tests.ok((select booked_by from listing_days where listing_id = current_setting('t.l')::uuid and day = current_date + 3) = current_setting('t.r2')::uuid,
                'someone else can book an expired day');
select tests.ok((select status from listing_days where listing_id = current_setting('t.l')::uuid and day = current_date + 4) = 'available',
                'the other expired day went back to available');
select tests.as_user(current_setting('t.r')::uuid);
select tests.ok(not exists (select 1 from jsonb_array_elements(my_bookings()) b where (b->>'day')::date = current_date + 4),
                'an expired request is gone from the renter''s bookings');
select tests.as_user(current_setting('t.o')::uuid);
select tests.throws($$select approve_booking(current_setting('t.l')::uuid, current_date + 4)$$, '找不到这个预约', 'an expired day cannot be accepted');
select tests.ok(exists (select 1 from jsonb_array_elements(my_listings()) l, jsonb_array_elements(l->'days') d
                        where d ? 'expires_at' and d ? 'request_id'), 'my_listings shows expires_at and request_id per day');

-- Hourly limit: the 11th request within an hour is refused.
select tests.as_owner();
insert into booking_requests(id, user_id, listing_id, created_at)
  select gen_random_uuid(), current_setting('t.r2')::uuid, current_setting('t.l')::uuid, now() - interval '10 minutes' from generate_series(1, 9);
select tests.as_user(current_setting('t.r2')::uuid);
select tests.throws($$select book_days(current_setting('t.l')::uuid, array[current_date + 4], '')$$, '一小时内预约太多次', '11th request within an hour is refused');
select tests.as_owner();
update booking_requests set created_at = now() - interval '61 minutes' where user_id = current_setting('t.r2')::uuid;
select tests.as_user(current_setting('t.r2')::uuid);
select book_days(current_setting('t.l')::uuid, array[current_date + 4], '');   -- an hour later it works again

-- The request log is not readable from the page.
select tests.throws($$select * from booking_requests$$, 'permission denied', 'booking_requests is not readable');
