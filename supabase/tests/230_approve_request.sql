-- Accept / decline a whole request: 202612091030_approve_request.sql.
-- Tested on local Postgres with Supabase stubs, not on her database.

select set_config('t.o', tests.new_user('owner@example.test')::text, true);
select set_config('t.r', tests.new_user('renter@example.test')::text, true);
select set_config('t.r2', tests.new_user('renter2@example.test')::text, true);
select tests.as_user(current_setting('t.o')::uuid);
select set_config('t.l', create_listing('{"pass_brand":"snowboard","nickname":"O","wechat":"o_wx"}'::jsonb,
  (select jsonb_agg(jsonb_build_object('day', current_date + i)) from generate_series(2, 9) i), '')::text, true);

-- Renter asks for three days in one go; the owner accepts them with one call.
select tests.as_user(current_setting('t.r')::uuid);
select set_config('t.q1', book_days(current_setting('t.l')::uuid, array[current_date + 2, current_date + 3, current_date + 4], '')->>'request_id', true);
select tests.as_user(current_setting('t.r2')::uuid);
select tests.throws($$select approve_request(current_setting('t.q1')::uuid)$$, '已经过期或被取消', 'someone else cannot accept a request on my item');
select tests.as_user(current_setting('t.o')::uuid);
select tests.ok((approve_request(current_setting('t.q1')::uuid)->>'days')::int = 3, 'approve_request accepts all three days');
select tests.as_owner();
select tests.ok((select count(*) from listing_days where listing_id = current_setting('t.l')::uuid and status = 'booked') = 3, 'all three days are booked');
select tests.ok((select count(*) from email_outbox where to_email = 'renter@example.test') = 1, 'the renter gets one email, not three');
select tests.ok((select subject from email_outbox where to_email = 'renter@example.test') like '%、%、%', 'the email lists the three days');
select tests.as_user(current_setting('t.r')::uuid);
select tests.ok((select count(*) from jsonb_array_elements(my_bookings()) b where b->>'status' = 'booked' and b->>'wechat' = 'o_wx') = 3,
                'the renter sees the contact on all three days');
select tests.as_user(current_setting('t.o')::uuid);
select tests.throws($$select approve_request(current_setting('t.q1')::uuid)$$, '已经过期或被取消', 'accepting twice is refused');

-- Decline a two-day request: both days open again.
select tests.as_user(current_setting('t.r2')::uuid);
select set_config('t.q2', book_days(current_setting('t.l')::uuid, array[current_date + 5, current_date + 6], '')->>'request_id', true);
select tests.as_user(current_setting('t.o')::uuid);
select tests.ok((decline_request(current_setting('t.q2')::uuid)->>'days')::int = 2, 'decline_request declines both days');
select tests.as_owner();
select tests.ok((select count(*) from listing_days where listing_id = current_setting('t.l')::uuid and day in (current_date + 5, current_date + 6)
                 and status = 'available' and booked_by is null and request_id is null) = 2, 'declined days are open and cleared');

-- An expired request cannot be accepted.
select tests.as_user(current_setting('t.r2')::uuid);
select set_config('t.q3', book_days(current_setting('t.l')::uuid, array[current_date + 7], '')->>'request_id', true);
select tests.as_owner();
update listing_days set expires_at = now() - interval '1 minute' where request_id = current_setting('t.q3')::uuid;
select tests.as_user(current_setting('t.o')::uuid);
select tests.throws($$select approve_request(current_setting('t.q3')::uuid)$$, '已经过期或被取消', 'an expired request cannot be accepted');

-- The old one-day functions still work (the page falls back to them).
select tests.as_user(current_setting('t.r2')::uuid);
select book_days(current_setting('t.l')::uuid, array[current_date + 8, current_date + 9], '');
select tests.as_user(current_setting('t.o')::uuid);
select approve_booking(current_setting('t.l')::uuid, current_date + 8);
select cancel_booking(current_setting('t.l')::uuid, current_date + 9);
select tests.as_owner();
select tests.ok((select status from listing_days where listing_id = current_setting('t.l')::uuid and day = current_date + 8) = 'booked', 'approve_booking still accepts one day');
select tests.ok((select status from listing_days where listing_id = current_setting('t.l')::uuid and day = current_date + 9) = 'available', 'cancel_booking still declines one day');

select tests.as_anon();
select tests.throws($$select approve_request(gen_random_uuid())$$, 'permission denied', 'anon cannot call approve_request');
select tests.throws($$select decline_request(gen_random_uuid())$$, 'permission denied', 'anon cannot call decline_request');
