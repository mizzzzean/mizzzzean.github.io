-- Minimal stand-ins for what a Supabase project provides, so the migrations can run on
-- plain Postgres (PGlite) for local tests. This is NOT her database; results are
-- "tested on local Postgres with Supabase stubs".

-- Roles PostgREST switches to. service_role bypasses row-level security, as on Supabase.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin noinherit; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin noinherit; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin noinherit bypassrls; end if;
end $$;

grant usage on schema public to anon, authenticated, service_role;

-- Supabase's default privileges: new tables, sequences and functions in public are open to
-- the API roles unless a migration revokes them. Kept so grant/revoke mistakes show up here.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

-- auth schema: the columns the migrations read, plus the usual helpers.
create schema if not exists auth;
create table if not exists auth.users (
  id                 uuid primary key default gen_random_uuid(),
  email              text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  last_sign_in_at    timestamptz,
  email_confirmed_at timestamptz,
  raw_app_meta_data  jsonb not null default '{}'::jsonb,
  raw_user_meta_data jsonb not null default '{}'::jsonb
);

-- Same definitions as Supabase: the caller comes from the request's JWT settings.
create or replace function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
                  (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid
$$;
create or replace function auth.role() returns text language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''),
                  (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'))::text
$$;
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
$$;
create or replace function auth.email() returns text language sql stable as $$
  select auth.jwt() ->> 'email'
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on all functions in schema auth to anon, authenticated, service_role;

-- Helpers for supabase/tests/*.sql (schema "tests"; not part of any migration).
create schema if not exists tests;
grant usage on schema tests to anon, authenticated, service_role;

-- Make a user in auth.users and return its id.
create or replace function tests.new_user(p_email text) returns uuid language sql as $$
  insert into auth.users (email, email_confirmed_at, last_sign_in_at) values (p_email, now(), now()) returning id
$$;

-- Act as a signed-in user / a guest / the owner (superuser), for the rest of the transaction.
create or replace function tests.as_user(p_id uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_id::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
create or replace function tests.as_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('role', 'anon', true);
end $$;
create or replace function tests.as_owner() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('role', 'none', true);
end $$;

-- Fail with a message unless cond is true.
create or replace function tests.ok(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FAILED: %', msg; end if;
end $$;

-- Run sql and fail unless it raises an error whose message matches pattern (case-insensitive regex).
create or replace function tests.throws(sql text, pattern text, msg text) returns void language plpgsql as $$
begin
  begin
    execute sql;
  exception when others then
    if sqlerrm ~* pattern then return; end if;
    raise exception 'FAILED: % (error was: %)', msg, sqlerrm;
  end;
  raise exception 'FAILED: % (no error raised)', msg;
end $$;
grant execute on all functions in schema tests to anon, authenticated, service_role;
