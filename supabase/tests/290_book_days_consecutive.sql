-- Consecutive days: 202612121000_book_days_consecutive.sql (a request must be one unbroken run of days).
-- Tested on local Postgres with Supabase stubs, not on her database.

select set_config('t.o', tests.new_user('owner@example.test')::text, true);
select set_config('t.r', tests.new_user('renter@example.test')::text, true);

-- The owner opens 23 and 25 only (here: +3 and +5), and a second item with +3, +4, +5.
select tests.as_user(current_setting('t.o')::uuid);
select set_config('t.gap', create_listing('{"pass_brand":"snowboard","nickname":"O","wechat":"o_wx"}'::jsonb,
  jsonb_build_array(jsonb_build_object('day', current_date + 3), jsonb_build_object('day', current_date + 5)), '')::text, true);
select set_config('t.full', create_listing('{"pass_brand":"ski","nickname":"O","wechat":"o_wx"}'::jsonb,
  jsonb_build_array(jsonb_build_object('day', current_date + 3), jsonb_build_object('day', current_date + 4),
                    jsonb_build_object('day', current_date + 5)), '')::text, true);

select tests.as_user(current_setting('t.r')::uuid);
select tests.throws($$select book_days(current_setting('t.gap')::uuid, array[current_date + 3, current_date + 5], '')$$,
                    '要选连着的日子，中间不能断开', 'two open days with a gap between them cannot be booked together');
select tests.throws($$select book_days(current_setting('t.full')::uuid, array[current_date + 3, current_date + 5], '')$$,
                    '要选连着的日子，中间不能断开', 'skipping a day is refused even when the middle day is open');
select tests.as_owner();
select tests.ok((select count(*) = 0 from listing_days where booked_by = current_setting('t.r')::uuid), 'a refused request holds nothing');
select tests.as_user(current_setting('t.r')::uuid);
select book_days(current_setting('t.gap')::uuid, array[current_date + 5], '');
select tests.as_owner();
select tests.ok((select count(*) = 1 from listing_days where booked_by = current_setting('t.r')::uuid), 'a single open day can still be booked');
select tests.as_user(current_setting('t.r')::uuid);
select book_days(current_setting('t.full')::uuid, array[current_date + 5, current_date + 3, current_date + 4, current_date + 4], '');
select tests.as_owner();
select tests.ok((select count(*) = 3 from listing_days where listing_id = current_setting('t.full')::uuid and booked_by = current_setting('t.r')::uuid),
                'a run of days in any order (duplicates ignored) is booked');
