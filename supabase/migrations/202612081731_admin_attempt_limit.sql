-- reconstructed from claude/schema-transfer dd1748b9d980cabe4ba6a46439beb975f434e87f (mig.sql, "admin attempt limit"); live database may differ
-- Historical file: already run on the live database. Do not run it again there.

-- 管理员密码试错限制：连续错 5 次，锁 15 分钟。用 sequence 记数，因为报错会回滚普通表的写入，sequence 不会
create sequence if not exists admin_fail_n minvalue 0 start 0;
create sequence if not exists admin_fail_at minvalue 0 start 0;
revoke all on sequence admin_fail_n, admin_fail_at from anon, authenticated;

create or replace function _check_admin(pw text) returns void
language plpgsql security definer set search_path = public as $$
declare c admin_config; n bigint; at bigint; t bigint := floor(extract(epoch from clock_timestamp()));
begin
  select last_value into n from admin_fail_n;
  select last_value into at from admin_fail_at;
  if n >= 5 and t - at < 900 then raise exception '试错次数太多，请 15 分钟后再试'; end if;
  select * into c from admin_config where id = 1;
  if c is null then raise exception '管理员密码还没有设置'; end if;
  if pw is null or _hash(c.pw_salt || pw) <> c.pw_hash then
    perform setval('admin_fail_n', case when t - at >= 900 then 1 else n + 1 end);
    perform setval('admin_fail_at', t);
    perform pg_sleep(1);
    raise exception '管理员密码错误';
  end if;
  if n > 0 then perform setval('admin_fail_n', 0); end if;
end $$;

create or replace function set_admin_password(pw text) returns text
language plpgsql security definer set search_path = public as $$
declare s text := _new_token();
begin
  if length(pw) < 4 then raise exception '密码至少 4 位'; end if;
  insert into admin_config(id, pw_hash, pw_salt) values (1, _hash(s || pw), s)
  on conflict (id) do update set pw_hash = excluded.pw_hash, pw_salt = excluded.pw_salt;
  perform setval('admin_fail_n', 0);
  return '管理员密码已设置';
end $$;
revoke all on function set_admin_password(text) from public, anon, authenticated;

select (select last_value from admin_fail_n) as n, (select count(*) from admin_config) as has_pw,
       has_function_privilege('anon', 'set_admin_password(text)', 'execute') as anon_can_set;
