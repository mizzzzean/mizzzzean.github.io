-- 管理员后台第二步（最终版）：只认 admins 表里的账号，旧密码不再能进后台。
-- Admin gate, step 2 of 2 (final): only accounts in `admins` may use admin functions; the shared password no
-- longer works.
-- Written by helper 2 on puppy/security, 2026-12-09. Migration written, not applied; tested on local Postgres
-- with Supabase stubs only, untested against the real schema.
--
-- ⚠️ Run ONLY after you are in `admins` (README step S6) and have opened the admin page signed in, without a
--    password. The file refuses to run while `admins` is empty on a database that has users.
-- What it does: `_check_admin(pw)` ignores the password and passes only for an account in `admins`.
--   admin_config (the old password hash) and `_check_admin_pw` are kept but unused, so undo is one function.
-- Run order: after 202612091000_admin_gate_account.sql and S6.
-- Undo: re-run the `_check_admin` part of 202612091000_admin_gate_account.sql (password works again).

begin;

do $$ begin
  if exists (select 1 from auth.users) and not exists (select 1 from admins) then
    raise exception '先把自己加进 admins 表（README 的 S6），再运行这个文件 / Add yourself to admins first (README step S6)';
  end if;
end $$;

create or replace function _check_admin(pw text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from admins where user_id = auth.uid()) then
    raise exception '只有管理员账号能进后台';
  end if;
end $$;

revoke execute on function _check_admin(text) from public, anon, authenticated;
revoke execute on function _check_admin_pw(text) from public, anon, authenticated;

commit;

notify pgrst, 'reload schema';
