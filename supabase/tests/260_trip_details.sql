-- listings trip details + set_listing_trip (migration 202612091300_trip_details.sql).
select set_config('t.o', tests.new_user('trip-owner@example.test')::text, true);
select set_config('t.x', tests.new_user('trip-other@example.test')::text, true);
select tests.as_user(current_setting('t.o')::uuid);
select set_config('t.l', create_listing('{"pass_brand":"snowboard","nickname":"Owner","wechat":"wx_o","price":"30"}'::jsonb,
                                       jsonb_build_array(jsonb_build_object('day', current_date + 3), jsonb_build_object('day', current_date + 4)), '')::text, true);

-- Owner sets rules, deposit, return place and slots; public_listings shows them.
select set_listing_trip(current_setting('t.l')::uuid, array['wax_ok','late_tell'], 50, '  Bellevue 98004 ', 'am', 'eve');
select tests.ok((select rules from public_listings where id = current_setting('t.l')::uuid) = array['wax_ok','late_tell'], 'rules saved and visible');
select tests.ok((select deposit from public_listings where id = current_setting('t.l')::uuid) = 50, 'deposit saved');
select tests.ok((select return_city from public_listings where id = current_setting('t.l')::uuid) = 'Bellevue 98004', 'return place trimmed');
select tests.ok((select pickup_slot || '/' || return_slot from public_listings where id = current_setting('t.l')::uuid) = 'am/eve', 'slots saved');
select tests.ok((my_listings()->0->'rules') = '["wax_ok","late_tell"]'::jsonb, 'my_listings has rules');
-- Empty return place = same place.
select set_listing_trip(current_setting('t.l')::uuid, array[]::text[], null, '', '', '');
select tests.ok((select return_city is null and deposit is null and rules = '{}' from public_listings where id = current_setting('t.l')::uuid), 'clearing works');

-- Refusals.
select set_listing_trip(current_setting('t.l')::uuid, array['  还之前擦干就行，晚还先说一声  '], null, '', '', '');
select tests.ok((select rules from public_listings where id = current_setting('t.l')::uuid) = array['还之前擦干就行，晚还先说一声'], 'free-text rules saved (trimmed)');
select set_listing_trip(current_setting('t.l')::uuid, array['   '], null, '', '', '');
select tests.ok((select rules from public_listings where id = current_setting('t.l')::uuid) = '{}', 'blank rules saved as empty');
select tests.throws($$select set_listing_trip(current_setting('t.l')::uuid, array[repeat('x', 601)], null, '', '', '')$$, 'listings_rules_text', 'rules over 600 characters refused');
select tests.throws($$select set_listing_trip(current_setting('t.l')::uuid, array[]::text[], 5000, '', '', '')$$, 'listings_deposit_range', 'deposit over 2000 refused');
select tests.throws($$select set_listing_trip(current_setting('t.l')::uuid, array[]::text[], null, '', 'noon', '')$$, 'listings_slots', 'bad slot refused');
select tests.as_user(current_setting('t.x')::uuid);
select tests.throws($$select set_listing_trip(current_setting('t.l')::uuid, array['dry'], null, '', '', '')$$, '找不到这件东西', 'non-owner refused');

-- The renter's my_bookings carries the new keys.
select book_days(current_setting('t.l')::uuid, array[current_date + 3], 'test');
select tests.ok((my_bookings()->0) ? 'rules' and (my_bookings()->0) ? 'return_city', 'my_bookings has the trip keys');

-- Guests: guest_listings unchanged (no rules column), anon cannot call the setter.
select tests.as_anon();
select tests.throws('select rules from guest_listings', 'does not exist', 'guest_listings has no rules');
select tests.throws($$select set_listing_trip(current_setting('t.l')::uuid, array[]::text[], null, '', '', '')$$, 'permission denied', 'anon cannot set trip details');
