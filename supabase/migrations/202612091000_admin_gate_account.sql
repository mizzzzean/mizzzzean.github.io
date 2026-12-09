-- 管理员后台第一步（过渡版）：用你登录的账号进后台，旧密码暂时还能用。
-- Admin gate, step 1 of 2 (transitional): admin power belongs to signed-in accounts listed in `admins`;
-- the old shared password still works meanwhile, so nobody is locked out.
-- Written by helper 2 on puppy/security, 2026-12-09. Migration written, not applied; tested on local Postgres
-- with Supabase stubs only, untested against the real schema.
--
-- What it does:
--   1. Table `admins(user_id)`: the accounts that may use the admin page. Nobody can read it through the API.
--   2. `_check_admin(pw)`: passes when the caller's account is in `admins`; otherwise checks the password.
--   3. Wrong-password limit per caller instead of one global counter: 5 tries per 15 minutes per account
--      (64 counters, the caller's account picks one). A stranger can no longer lock everyone out at once, and
--      requests sent in parallel can't get extra guesses (nextval is atomic). Counters are sequences on purpose:
--      a failed check raises an error, which rolls back table writes but not sequence values.
--   4. `set_admin_password`: at least 8 characters (was 4).
--   5. All admin_* functions: no longer callable by anon (signed-out visitors); signed-in accounts only.
--   6. `is_admin()`: true when the caller's account is in `admins`; the page uses it to show the admin link.
-- Run order: any time after S1. BEFORE it, the puppy/dev page must be live (it calls admin_* signed in);
-- the page that is live today calls admin_* signed out and would get "permission denied" after this file.
-- Then: add yourself to `admins` (README step S6), then later 202612091040_admin_gate_final.sql.
--
-- 把自己加成管理员（把邮箱换成你登录网站用的那个）/ Add yourself (use the email you sign in with):
--   insert into admins(user_id) select id from auth.users where email = 'you@example.com' on conflict do nothing;

begin;

create table if not exists admins (
  user_id  uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table admins enable row level security;
revoke all on admins from anon, authenticated;

do $$ begin
  for i in 0..63 loop
    execute format('create sequence if not exists admin_fail_b%s minvalue 0 start 0', i);
    execute format('revoke all on sequence admin_fail_b%s from anon, authenticated', i);
  end loop;
end $$;

-- Password path. Counter value = window start (epoch seconds) * 1000 + tries in that window.
create or replace function _check_admin_pw(pw text) returns void
language plpgsql security definer set search_path = public as $$
declare c admin_config; t bigint := floor(extract(epoch from clock_timestamp()));
        seq text := 'admin_fail_b' || (hashtext(coalesce(auth.uid()::text, 'anon')) & 63);
        v bigint; k bigint;
begin
  if coalesce(pw, '') = '' then raise exception '管理员密码错误'; end if;
  v := nextval(seq); k := v % 1000;
  if t - v / 1000 >= 900 then perform setval(seq, t * 1000 + 1); k := 1;
  elsif k > 5 then raise exception '试错次数太多，请 15 分钟后再试'; end if;
  select * into c from admin_config where id = 1;
  if c is null then raise exception '管理员密码还没有设置'; end if;
  if _hash(c.pw_salt || pw) <> c.pw_hash then
    perform pg_sleep(1);
    raise exception '管理员密码错误';
  end if;
  perform setval(seq, t * 1000);   -- 密码对了：清零这个人的次数
end $$;

create or replace function _check_admin(pw text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and exists (select 1 from admins where user_id = auth.uid()) then return; end if;
  perform _check_admin_pw(pw);
end $$;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (select 1 from admins where user_id = auth.uid())
$$;

create or replace function set_admin_password(pw text) returns text
language plpgsql security definer set search_path = public as $$
declare s text := _new_token();
begin
  if length(coalesce(pw, '')) < 8 then raise exception '密码至少 8 位'; end if;
  insert into admin_config(id, pw_hash, pw_salt) values (1, _hash(s || pw), s)
  on conflict (id) do update set pw_hash = excluded.pw_hash, pw_salt = excluded.pw_salt;
  return '管理员密码已设置';
end $$;

revoke execute on function _check_admin_pw(text) from public, anon, authenticated;
revoke execute on function _check_admin(text) from public, anon, authenticated;
revoke execute on function set_admin_password(text) from public, anon, authenticated;
-- is_admin: also for signed-out visitors (always false for them), so the page can hide the admin link.
revoke execute on function is_admin() from public;
grant execute on function is_admin() to anon, authenticated;

revoke execute on function admin_list(text) from public, anon;
revoke execute on function admin_create(text, jsonb, jsonb) from public, anon;
revoke execute on function admin_update(text, uuid, jsonb, jsonb) from public, anon;
revoke execute on function admin_set_status(text, uuid, text) from public, anon;
revoke execute on function admin_delete(text, uuid) from public, anon;
revoke execute on function admin_users(text) from public, anon;
revoke execute on function admin_reports(text) from public, anon;
revoke execute on function admin_close_report(text, uuid) from public, anon;
grant execute on function admin_list(text) to authenticated;
grant execute on function admin_create(text, jsonb, jsonb) to authenticated;
grant execute on function admin_update(text, uuid, jsonb, jsonb) to authenticated;
grant execute on function admin_set_status(text, uuid, text) to authenticated;
grant execute on function admin_delete(text, uuid) to authenticated;
grant execute on function admin_users(text) to authenticated;
grant execute on function admin_reports(text) to authenticated;
grant execute on function admin_close_report(text, uuid) to authenticated;

commit;

notify pgrst, 'reload schema';
