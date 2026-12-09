-- reconstructed from claude/schema-transfer f86370b8f7fe9c4c87057a84edb343045e3ddc3b (mig.sql, "alert intro migration"); live database may differ
-- Historical file: already run on the live database. Do not run it again there.

alter table alerts add column if not exists intro text not null default '';

create or replace function my_alerts() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_agg(jsonb_build_object('id', id, 'pass_product', pass_product, 'gender', gender, 'day', day, 'intro', intro, 'notified', notified_at is not null) order by day)
                   from alerts where user_id = _me() and day >= current_date - 1), '[]'::jsonb)
$$;

drop function if exists add_alert(text, date, text);
create or replace function add_alert(pass_product text, day date, gender text default '', intro text default '') returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  if day is null or day < current_date then raise exception '请选明天或以后的日期'; end if;
  if coalesce(add_alert.pass_product, '') not in ('ski','snowboard','helmet','goggles','poles','boots','pants','other') then raise exception '请选物品类型'; end if;
  if coalesce(add_alert.gender, '') not in ('', 'm', 'f') then raise exception '请选男款、女款或都行'; end if;
  if (select count(*) from alerts where user_id = me and alerts.day >= current_date) >= 20 then raise exception '提醒太多了，先删掉几个'; end if;
  insert into alerts(user_id, pass_product, gender, day, intro) values (me, left(coalesce(add_alert.pass_product, ''), 40), coalesce(add_alert.gender, ''), add_alert.day, left(trim(coalesce(add_alert.intro, '')), 150));
exception when unique_violation then raise exception '这个提醒已经有了';
end $$;

create or replace function my_wishes() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_agg(w order by w->>'day') from (
    select distinct jsonb_build_object('id', a.id, 'day', a.day, 'pass_product', a.pass_product, 'gender', a.gender, 'intro', a.intro) as w
      from alerts a join listings l on l.owner_id = _me() and l.status = 'active'
       and a.pass_product = l.pass_brand and (a.gender = '' or l.gender = '' or a.gender = l.gender)
     where a.day >= current_date and a.user_id <> _me()
     limit 50) x), '[]'::jsonb)
$$;

revoke execute on function add_alert(text, date, text, text), my_wishes() from public, anon;
grant execute on function add_alert(text, date, text, text), my_wishes() to authenticated;

notify pgrst, 'reload schema';

select count(*) as alerts from alerts;