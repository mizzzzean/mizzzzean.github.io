-- Smoke test for the local test database (scripts/test-migrations.mjs) and an example to copy.
-- Helpers: tests.new_user(email), tests.as_user(id), tests.as_anon(), tests.as_owner(),
--          tests.ok(condition, message), tests.throws(sql, error_regex, message).
-- The file runs in one transaction that is rolled back afterwards.

-- A signed-in user.
select set_config('t.u1', tests.new_user('rider1@example.test')::text, true);

-- Guests: can read the guest view, cannot touch tables or member functions.
select tests.as_anon();
select tests.ok((select count(*) >= 0 from guest_listings), 'anon reads guest_listings');
select tests.throws('select * from listings', 'permission denied', 'anon cannot read listings table');
select tests.throws($$select create_listing('{}'::jsonb, '[]'::jsonb, '')$$, 'permission denied', 'anon cannot call create_listing');

-- Signed-in user: creates a listing and sees it in my_listings.
select tests.as_user(current_setting('t.u1')::uuid);
select tests.ok(auth.uid() = current_setting('t.u1')::uuid, 'auth.uid() is the signed-in user');
select create_listing('{"pass_brand":"snowboard","nickname":"Test","wechat":"test_wx","price":"25"}'::jsonb,
                      jsonb_build_array(jsonb_build_object('day', current_date + 3)), '');
select tests.ok(jsonb_array_length(my_listings()) = 1, 'my_listings returns the new listing');
select tests.throws($$select create_listing('{"pass_brand":"snowboard","nickname":"Test"}'::jsonb, '[]'::jsonb, '')$$,
                    '至少填一个', 'a listing needs at least one contact');

-- Another user does not see it as theirs.
select tests.as_owner();
select set_config('t.u2', tests.new_user('rider2@example.test')::text, true);
select tests.as_user(current_setting('t.u2')::uuid);
select tests.ok(jsonb_array_length(my_listings()) = 0, 'another user has no listings');
