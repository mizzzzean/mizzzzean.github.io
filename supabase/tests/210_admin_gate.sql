-- Admin gate: 202612091000_admin_gate_account.sql + 202612091040_admin_gate_final.sql.
-- Tested on local Postgres with Supabase stubs, not on her database.

select set_config('t.a', tests.new_user('admin@example.test')::text, true);
select set_config('t.u', tests.new_user('rider@example.test')::text, true);
insert into admins(user_id) values (current_setting('t.a')::uuid);
select set_admin_password('correct horse battery');
select tests.throws($$select set_admin_password('short7!')$$, '至少 8 位', 'admin password needs 8+ characters');

-- Signed-out visitors: no admin functions at all.
select tests.as_anon();
select tests.ok(is_admin() = false, 'is_admin() is false when signed out');
select tests.throws($$select admin_list('correct horse battery')$$, 'permission denied', 'anon cannot call admin_list');
select tests.throws($$select admin_users('x')$$, 'permission denied', 'anon cannot call admin_users');
select tests.throws($$select admin_set_status('x', gen_random_uuid(), 'hidden')$$, 'permission denied', 'anon cannot call admin_set_status');
select tests.throws($$select admin_close_report('x', gen_random_uuid())$$, 'permission denied', 'anon cannot call admin_close_report');

-- Signed in, not an admin: refused, even with the right password (final gate).
select tests.as_user(current_setting('t.u')::uuid);
select tests.ok(is_admin() = false, 'is_admin() is false for a normal account');
select tests.throws($$select admin_list('correct horse battery')$$, '只有管理员账号', 'non-admin refused even with the right password');
select tests.throws($$select admin_users(null)$$, '只有管理员账号', 'non-admin refused without a password');
select tests.throws($$select _check_admin_pw('x')$$, 'permission denied', 'the password helper is not callable from the page');
select tests.throws($$select * from admins$$, 'permission denied', 'admins table is not readable');

-- Signed in as an admin: works with no password.
select tests.as_user(current_setting('t.a')::uuid);
select tests.ok(is_admin(), 'is_admin() is true for an account in admins');
select tests.ok(jsonb_typeof(admin_list(null)) = 'array', 'admin_list works for an admin without a password');
select tests.ok(jsonb_typeof(admin_users('')) = 'array', 'admin_users works for an admin without a password');

-- Transitional password path (_check_admin_pw): limit per caller. Runs as the owner with the caller set by hand,
-- because the page can't call the helper directly.
select tests.as_owner();
do $$ declare a uuid := current_setting('t.u')::uuid; b uuid;
begin
  loop   -- a second account whose counter is a different one of the 64
    b := tests.new_user('other-' || gen_random_uuid() || '@example.test');
    exit when (hashtext(a::text) & 63) <> (hashtext(b::text) & 63);
  end loop;
  perform set_config('t.v', b::text, true);
  perform setval('admin_fail_b' || (hashtext(a::text) & 63), 0);
  perform setval('admin_fail_b' || (hashtext(b::text) & 63), 0);
end $$;

select set_config('request.jwt.claim.sub', current_setting('t.u'), true);
select tests.ok(auth.uid() = current_setting('t.u')::uuid, 'acting as the rider');
select _check_admin_pw('correct horse battery');
select tests.throws($$select _check_admin_pw('')$$, '管理员密码错误', 'an empty password is refused');
select tests.throws($$select _check_admin_pw('wrong-1')$$, '管理员密码错误', 'wrong try 1');
select tests.throws($$select _check_admin_pw('wrong-2')$$, '管理员密码错误', 'wrong try 2');
select tests.throws($$select _check_admin_pw('wrong-3')$$, '管理员密码错误', 'wrong try 3');
select tests.throws($$select _check_admin_pw('wrong-4')$$, '管理员密码错误', 'wrong try 4');
select tests.throws($$select _check_admin_pw('wrong-5')$$, '管理员密码错误', 'wrong try 5');
select tests.throws($$select _check_admin_pw('correct horse battery')$$, '试错次数太多', '6th try within 15 minutes is blocked, even with the right password');

-- The failures above raised errors (rolled back), yet the count stuck: sequences are not rolled back.
select set_config('request.jwt.claim.sub', current_setting('t.v'), true);
select _check_admin_pw('correct horse battery');   -- another account is not locked out

-- After 15 minutes the rider can try again.
select setval('admin_fail_b' || (hashtext(current_setting('t.u')) & 63), (floor(extract(epoch from clock_timestamp()))::bigint - 901) * 1000 + 9);
select set_config('request.jwt.claim.sub', current_setting('t.u'), true);
select _check_admin_pw('correct horse battery');
