-- reconstructed from claude/schema-transfer 95f1ef53bf0a52b0c60884afdbdd0264c64a852a (schema.sql, "Temporary: database schema for setup"); live database may differ
-- Historical file: already run on the live database. Do not run it again there.

-- beforeitmelts 数据库结构（邮箱登录 + 游客 + 预约）
-- 在 Supabase 后台 → SQL Editor 里整段粘贴运行一次即可。
-- 运行完后，再单独运行一行设置管理员密码（见文件末尾）。

-- ========== 表 ==========
create table if not exists listings (
  id            uuid primary key default gen_random_uuid(),
  pass_brand    text not null check (pass_brand in ('epic','ikon')),
  pass_product  text not null default '' check (length(pass_product) <= 40),
  resorts       text[] not null default '{}',          -- 愿意出租的雪场
  city          text not null default '' check (length(city) <= 60),
  nickname      text not null check (length(nickname) between 1 and 30),
  wechat        text not null default '' check (length(wechat) <= 60),
  instagram     text not null default '' check (length(instagram) <= 60),
  xhs           text not null default '' check (length(xhs) <= 60),
  price         numeric(8,2) check (price is null or (price >= 0 and price < 100000)),
  currency      text not null default 'USD' check (currency in ('USD','RMB')),
  notes         text not null default '' check (length(notes) <= 500),
  status        text not null default 'active' check (status in ('active','hidden')),
  owner_id      uuid references auth.users(id) on delete cascade,   -- 发布人（登录用户）；管理员代发时为空
  created_by    text not null default 'holder' check (created_by in ('holder','admin')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- 每一天的状态。已租出的日子可以记录租给谁、价格、押金（只有卡主和管理员看得到）
create table if not exists listing_days (
  listing_id     uuid not null references listings(id) on delete cascade,
  day            date not null,
  status         text not null check (status in ('available','rented','pending','booked')),
  renter         text not null default '' check (length(renter) <= 60),
  price          numeric(8,2) check (price is null or (price >= 0 and price < 100000)),
  deposit        boolean not null default false,
  deposit_amount numeric(8,2) check (deposit_amount is null or (deposit_amount >= 0 and deposit_amount < 100000)),
  deposit_back   boolean not null default false,
  note           text not null default '' check (length(note) <= 200),
  booked_by      uuid references auth.users(id) on delete set null,   -- 预约的人（pending = 等卡主同意，booked = 卡主已同意）
  booker_email   text not null default '',
  booked_at      timestamptz,
  primary key (listing_id, day)
);

-- 待发邮件：有人预约时往这里写一行，由发信程序（上线时接 Brevo）发给卡主
create table if not exists email_outbox (
  id         bigint generated always as identity primary key,
  to_email   text not null,
  subject    text not null,
  body       text not null,
  created_at timestamptz not null default now(),
  sent_at    timestamptz
);
alter table email_outbox enable row level security;
revoke all on email_outbox from anon, authenticated;

create table if not exists admin_config (
  id       int primary key default 1 check (id = 1),
  pw_hash  text not null,
  pw_salt  text not null
);

create index if not exists listing_days_day_idx on listing_days(day);
create index if not exists listings_created_idx on listings(created_at);
create index if not exists listings_owner_idx on listings(owner_id);

alter table listings enable row level security;
alter table listing_days enable row level security;
alter table admin_config enable row level security;
revoke all on listings, listing_days, admin_config from anon, authenticated;

-- ========== 找卡视图：只有登录用户能看，只看得到「可租」的日子 ==========
drop view if exists public_listings;
create view public_listings as   -- 没有联系方式：对方同意预约后，才在 my_bookings 里给
select l.id, l.pass_brand, l.pass_product, l.resorts, l.city, l.nickname,
       l.price, l.currency, l.notes,
       l.created_at, l.updated_at,
       coalesce((select array_agg(d.day order by d.day) from listing_days d
                 where d.listing_id = l.id and d.status = 'available'
                   and d.day >= current_date - 1), '{}') as available_days,
       coalesce(l.owner_id = auth.uid(), false) as is_mine
from listings l
where l.status = 'active';

revoke all on public_listings from anon;
grant select on public_listings to authenticated;

-- ========== 游客视图：不登录只能看有哪些卡，没有称呼、城市、日期、联系方式、价格和备注 ==========
drop view if exists guest_listings;
create view guest_listings as
select l.id, l.pass_brand, l.pass_product, l.created_at, l.updated_at
from listings l
where l.status = 'active'
  and exists (select 1 from listing_days d where d.listing_id = l.id and d.status = 'available' and d.day >= current_date - 1);

grant select on guest_listings to anon, authenticated;

-- ========== 内部工具函数 ==========
create or replace function _hash(t text) returns text
language sql immutable as $$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;

create or replace function _new_token() returns text
language sql volatile as $$
  select replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
$$;

create or replace function _check_admin(pw text) returns void
language plpgsql security definer set search_path = public as $$
declare c admin_config;
begin
  select * into c from admin_config where id = 1;
  if c is null then raise exception '管理员密码还没有设置'; end if;
  if pw is null or _hash(c.pw_salt || pw) <> c.pw_hash then
    perform pg_sleep(1);
    raise exception '管理员密码错误';
  end if;
end $$;

create or replace function _num(v text) returns numeric
language plpgsql immutable as $$
begin
  if v is null or trim(v) = '' then return null; end if;
  return trim(v)::numeric;
exception when others then raise exception '金额请填数字';
end $$;

-- 校验并清洗输入的雪卡信息
create or replace function _clean(p jsonb) returns jsonb
language plpgsql immutable as $$
declare r jsonb;
begin
  r := jsonb_build_object(
    'pass_brand',   lower(trim(coalesce(p->>'pass_brand', ''))),
    'pass_product', left(trim(coalesce(p->>'pass_product', '')), 40),
    'resorts',      coalesce(p->'resorts', '[]'::jsonb),
    'city',         left(trim(coalesce(p->>'city', '')), 60),
    'nickname',     left(trim(coalesce(p->>'nickname', '')), 30),
    'wechat',       left(trim(coalesce(p->>'wechat', '')), 60),
    'instagram',    left(trim(coalesce(p->>'instagram', '')), 60),
    'xhs',          left(trim(coalesce(p->>'xhs', '')), 60),
    'price',        p->>'price',
    'currency',     coalesce(nullif(p->>'currency', ''), 'USD'),
    'notes',        left(trim(coalesce(p->>'notes', '')), 500)
  );
  if jsonb_typeof(r->'resorts') <> 'array' or jsonb_array_length(r->'resorts') > 80 then
    raise exception '雪场选择有误';
  end if;
  if r->>'nickname' = '' then raise exception '请填写称呼'; end if;
  if r->>'wechat' = '' and r->>'instagram' = '' and r->>'xhs' = '' then
    raise exception '微信、Instagram、小红书至少填一个';
  end if;
  return r;
end $$;

-- 写入某张卡的全部日期（覆盖原有）。days 是数组，每项：
-- {"day":"2026-12-20","status":"available"} 或
-- {"day":"2026-12-21","status":"rented","renter":"小王","price":"60","deposit":true,"deposit_amount":"200","deposit_back":false,"note":""}
create or replace function _set_days(lid uuid, days jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if days is null then days := '[]'; end if;
  if jsonb_typeof(days) <> 'array' or jsonb_array_length(days) > 400 then raise exception '日期太多了'; end if;
  delete from listing_days where listing_id = lid and status not in ('pending','booked');   -- 有人预约的日子不动
  insert into listing_days(listing_id, day, status, renter, price, deposit, deposit_amount, deposit_back, note)
  select distinct on ((x->>'day')::date) lid, (x->>'day')::date,
         case when x->>'status' = 'rented' then 'rented' else 'available' end,
         left(trim(coalesce(x->>'renter', '')), 60),
         _num(x->>'price'),
         coalesce((x->>'deposit')::boolean, false),
         _num(x->>'deposit_amount'),
         coalesce((x->>'deposit_back')::boolean, false),
         left(trim(coalesce(x->>'note', '')), 200)
  from jsonb_array_elements(days) x
  where (x->>'day')::date between current_date - 400 and current_date + 550
  order by (x->>'day')::date
  on conflict (listing_id, day) do nothing;
  perform _notify_alerts(lid);
end $$;

create or replace function _days_json(lid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'day', day, 'status', status, 'renter', renter, 'price', price, 'deposit', deposit,
           'deposit_amount', deposit_amount, 'deposit_back', deposit_back, 'note', note,
           'booker_email', booker_email, 'booked_at', booked_at) order by day), '[]')
  from listing_days where listing_id = lid
$$;

create or replace function _insert_listing(c jsonb, owner uuid, by_who text) returns uuid
language plpgsql security definer set search_path = public as $$
declare lid uuid;
begin
  insert into listings(pass_brand, pass_product, resorts, city, nickname, wechat, instagram, xhs,
                       price, currency, notes, owner_id, created_by)
  values (c->>'pass_brand', c->>'pass_product',
          array(select jsonb_array_elements_text(c->'resorts')),
          c->>'city', c->>'nickname', c->>'wechat', c->>'instagram', c->>'xhs',
          _num(c->>'price'), c->>'currency', c->>'notes', owner, by_who)
  returning id into lid;
  return lid;
end $$;

create or replace function _update_listing(lid uuid, c jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  update listings set
    pass_brand = c->>'pass_brand', pass_product = c->>'pass_product',
    resorts = array(select jsonb_array_elements_text(c->'resorts')),
    city = c->>'city', nickname = c->>'nickname', wechat = c->>'wechat',
    instagram = c->>'instagram', xhs = c->>'xhs', price = _num(c->>'price'),
    currency = c->>'currency', notes = c->>'notes', updated_at = now()
  where id = lid;
end $$;

create or replace function _full_json(l listings) returns jsonb
language sql stable security definer set search_path = public as $$
  select to_jsonb(l) - 'owner_id' || jsonb_build_object('days', _days_json(l.id))
$$;

-- ========== 卡主用的函数（必须登录）==========
create or replace function _me() returns uuid
language plpgsql stable as $$
begin
  if auth.uid() is null then raise exception '请先登录'; end if;
  return auth.uid();
end $$;

create or replace function create_listing(listing jsonb, days jsonb, website text default '')
returns uuid language plpgsql security definer set search_path = public as $$
declare me uuid := _me(); lid uuid; n int;
begin
  if coalesce(website, '') <> '' then raise exception '提交失败'; end if;  -- 隐藏字段被填 = 机器人
  select count(*) into n from listings where owner_id = me and created_at > now() - interval '1 day';
  if n >= 10 then raise exception '今天发布太多了，明天再来吧'; end if;
  select count(*) into n from listings where created_at > now() - interval '1 minute';
  if n >= 20 then raise exception '系统繁忙，请稍后再试'; end if;
  lid := _insert_listing(_clean(listing), me, 'holder');
  perform _set_days(lid, days);
  return lid;
end $$;

create or replace function my_listings() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  return coalesce((select jsonb_agg(_full_json(l) order by l.created_at desc) from listings l where l.owner_id = me), '[]');
end $$;

create or replace function update_listing(listing_id uuid, listing jsonb, days jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  if not exists (select 1 from listings where id = listing_id and owner_id = me) then raise exception '找不到这张卡'; end if;
  perform _update_listing(listing_id, _clean(listing));
  perform _set_days(listing_id, days);
end $$;

create or replace function set_listing_status(listing_id uuid, new_status text) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  if new_status not in ('active','hidden') then raise exception '状态有误'; end if;
  update listings set status = new_status, updated_at = now() where id = listing_id and owner_id = me;
  if not found then raise exception '找不到这张卡'; end if;
end $$;

create or replace function delete_listing(listing_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  delete from listings where id = listing_id and owner_id = me;
  if not found then raise exception '找不到这张卡'; end if;
end $$;

-- ========== 预约（必须登录）==========
-- 预约先进入 pending（这几天先留着，别人看不到），并给卡主排一封提醒邮件；卡主 approve_booking 同意后才算数
create or replace function book_days(listing_id uuid, days date[], note text default '')
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := _me(); l listings; n int; my_email text; owner_email text; day_list text;
begin
  if days is null or coalesce(array_length(days, 1), 0) = 0 then raise exception '请先选日期'; end if;
  if array_length(days, 1) > 31 then raise exception '一次最多预约 31 天'; end if;
  select * into l from listings where id = listing_id and status = 'active';
  if l.id is null then raise exception '找不到这张卡'; end if;
  if l.owner_id = me then raise exception '不能预约自己的卡'; end if;
  select count(*) into n from listing_days d where d.booked_by = me and d.status in ('pending','booked') and d.day >= current_date;
  if n + array_length(days, 1) > 60 then raise exception '你预约的天数太多了，先取消一些再约'; end if;
  select email into my_email from auth.users where id = me;
  update listing_days d set status = 'pending', booked_by = me, booker_email = coalesce(my_email, ''),
         note = left(trim(coalesce(book_days.note, '')), 200), booked_at = now()
   where d.listing_id = book_days.listing_id and d.day = any(days) and d.status = 'available' and d.day >= current_date - 1;
  get diagnostics n = row_count;
  if n <> (select count(distinct x) from unnest(days) x) then raise exception '有的日期刚被别人约走了，请刷新再选'; end if;
  if l.owner_id is not null then
    select email into owner_email from auth.users where id = l.owner_id;
    select string_agg(to_char(x, 'MM/DD'), '、' order by x) into day_list from (select distinct unnest(days) x) t;
    if owner_email is not null then
      perform _queue_mail(l.owner_id, owner_email,
        '有人想预约你的雪卡，等你同意：' || day_list,
        coalesce(my_email, '有人') || ' 想预约你的 ' || coalesce(nullif(l.pass_product, ''), l.pass_brand) || '，日期：' || day_list || '。'
        || case when trim(coalesce(book_days.note, '')) <> '' then E'\n留言：' || left(trim(book_days.note), 200) else '' end
        || E'\n你同意了才算数。打开 beforeitmelts，点右上角头像，在「我的雪卡」里点同意或拒绝。');
    end if;
  end if;
end $$;

create or replace function my_bookings() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  return coalesce((select jsonb_agg(jsonb_build_object(
      'listing_id', l.id, 'day', d.day, 'status', d.status, 'note', d.note, 'pass_brand', l.pass_brand, 'pass_product', l.pass_product,
      'nickname', l.nickname, 'city', l.city, 'price', l.price, 'currency', l.currency,
      'wechat', case when d.status = 'booked' then l.wechat else '' end,
      'instagram', case when d.status = 'booked' then l.instagram else '' end,
      'xhs', case when d.status = 'booked' then l.xhs else '' end) order by d.day)
    from listing_days d join listings l on l.id = d.listing_id
    where d.booked_by = me and d.status in ('pending','booked')), '[]');
end $$;

-- 卡主同意预约，并给预约的人排一封通知邮件
create or replace function approve_booking(listing_id uuid, day date) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me(); to_mail text; to_uid uuid; prod text;
begin
  update listing_days d set status = 'booked'
   where d.listing_id = approve_booking.listing_id and d.day = approve_booking.day and d.status = 'pending'
     and exists (select 1 from listings l where l.id = d.listing_id and l.owner_id = me)
  returning d.booker_email, d.booked_by into to_mail, to_uid;
  if not found then raise exception '找不到这个预约'; end if;
  select coalesce(nullif(pass_product, ''), pass_brand) into prod from listings where id = approve_booking.listing_id;
  if coalesce(to_mail, '') <> '' then
    perform _queue_mail(to_uid, to_mail,
      '你的预约已确认：' || to_char(approve_booking.day, 'MM/DD'),
      '对方同意了你 ' || to_char(approve_booking.day, 'MM/DD') || ' 的 ' || prod || ' 预约。' || E'\n打开 beforeitmelts，在「我的预约」里可以看到对方的联系方式。');
  end if;
end $$;

-- 预约的人或卡主都可以取消 / 拒绝；之后这天重新变成可租
create or replace function cancel_booking(listing_id uuid, day date) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  update listing_days d set status = 'available', booked_by = null, booker_email = '', booked_at = null, note = ''
   where d.listing_id = cancel_booking.listing_id and d.day = cancel_booking.day and d.status in ('pending','booked')
     and (d.booked_by = me or exists (select 1 from listings l where l.id = d.listing_id and l.owner_id = me));
  if not found then raise exception '找不到这个预约'; end if;
  perform _notify_alerts(cancel_booking.listing_id);
end $$;

-- ========== 管理员函数（需要管理员密码）==========
create or replace function admin_list(pw text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform _check_admin(pw);
  return coalesce((select jsonb_agg(_full_json(l) order by l.created_at desc) from listings l), '[]');
end $$;

create or replace function admin_create(pw text, listing jsonb, days jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare lid uuid;
begin
  perform _check_admin(pw);
  lid := _insert_listing(_clean(listing), null, 'admin');
  perform _set_days(lid, days);
  return lid;
end $$;

create or replace function admin_update(pw text, listing_id uuid, listing jsonb, days jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform _check_admin(pw);
  perform _update_listing(listing_id, _clean(listing));
  perform _set_days(listing_id, days);
end $$;

create or replace function admin_set_status(pw text, listing_id uuid, new_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform _check_admin(pw);
  if new_status not in ('active','hidden') then raise exception '状态有误'; end if;
  update listings set status = new_status, updated_at = now() where id = listing_id;
end $$;

create or replace function admin_delete(pw text, listing_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform _check_admin(pw);
  delete from listings where id = listing_id;
end $$;

-- 设置管理员密码：只能在 SQL Editor 里运行，网站访客无法调用
create or replace function set_admin_password(pw text) returns text
language plpgsql security definer set search_path = public as $$
declare s text := _new_token();
begin
  if length(pw) < 8 then raise exception '密码至少 8 位'; end if;
  insert into admin_config(id, pw_hash, pw_salt) values (1, _hash(s || pw), s)
  on conflict (id) do update set pw_hash = excluded.pw_hash, pw_salt = excluded.pw_salt;
  return '管理员密码已设置';
end $$;

-- ========== 个人资料：名字和头像（头像是一张缩小后的小图）==========
create table if not exists profiles (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  name       text not null default '' check (char_length(name) <= 40),
  avatar     text not null default '' check (char_length(avatar) <= 60000),
  ride       text not null default '' check (ride in ('', 'snowboard', 'ski', 'both')),
  base       text not null default '' check (char_length(base) <= 60),   -- 常驻城市和 zip code，只有本人能看到
  email_on   boolean not null default true,   -- 关掉后不再收预约和提醒邮件（登录验证码照发）
  updated_at timestamptz not null default now()
);
alter table profiles enable row level security;
revoke all on profiles from anon, authenticated;

create or replace function my_profile() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('name', name, 'avatar', avatar, 'ride', ride, 'base', base, 'email_on', email_on) from profiles where user_id = _me()), '{}'::jsonb)
$$;

create or replace function save_profile(name text, avatar text default '', ride text default '', base text default '') returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  if char_length(coalesce(name, '')) > 40 then raise exception '名字太长了'; end if;
  if coalesce(avatar, '') <> '' and (avatar not like 'data:image/%' or char_length(avatar) > 60000) then raise exception '头像图片有问题，换一张试试'; end if;
  if coalesce(ride, '') not in ('', 'snowboard', 'ski', 'both') then ride := ''; end if;
  insert into profiles(user_id, name, avatar, ride, base)
  values (me, btrim(coalesce(name, '')), coalesce(avatar, ''), coalesce(ride, ''), left(btrim(coalesce(base, '')), 60))
  on conflict (user_id) do update set name = excluded.name, avatar = excluded.avatar, ride = excluded.ride, base = excluded.base, updated_at = now();
end $$;

create or replace function set_email_on(v boolean) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  insert into profiles(user_id, email_on) values (me, coalesce(v, true))
  on conflict (user_id) do update set email_on = excluded.email_on, updated_at = now();
end $$;

-- 排一封邮件；收件人在个人资料里关了邮件通知就不排
create or replace function _queue_mail(uid uuid, to_email text, subject text, body text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(to_email, '') = '' then return; end if;
  if uid is not null and exists (select 1 from profiles where user_id = uid and not email_on) then return; end if;
  insert into email_outbox(to_email, subject, body) values (to_email, subject, body);
end $$;

-- ========== 提醒：某天有卡挂出来就发一封邮件（每个提醒只发一次）==========
create table if not exists alerts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  pass_product text not null default '',     -- 这里存的是 ikon 或 epic
  day          date not null,
  created_at   timestamptz not null default now(),
  notified_at  timestamptz,
  unique (user_id, pass_product, day)
);
alter table alerts enable row level security;
revoke all on alerts from anon, authenticated;

create or replace function my_alerts() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_agg(jsonb_build_object('id', id, 'pass_product', pass_product, 'day', day, 'notified', notified_at is not null) order by day)
                   from alerts where user_id = _me() and day >= current_date - 1), '[]'::jsonb)
$$;

create or replace function add_alert(pass_product text, day date) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me();
begin
  if day is null or day < current_date then raise exception '请选明天或以后的日期'; end if;
  if coalesce(add_alert.pass_product, '') not in ('ikon', 'epic') then raise exception '请选 Ikon 或 Epic'; end if;
  if (select count(*) from alerts where user_id = me and alerts.day >= current_date) >= 20 then raise exception '提醒太多了，先删掉几个'; end if;
  insert into alerts(user_id, pass_product, day) values (me, left(coalesce(add_alert.pass_product, ''), 40), add_alert.day);
exception when unique_violation then raise exception '这个提醒已经有了';
end $$;

create or replace function delete_alert(alert_id uuid) returns void
language sql security definer set search_path = public as $$
  delete from alerts where id = alert_id and user_id = _me()
$$;

create or replace function _notify_alerts(lid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r record; m text;
begin
  for r in
    update alerts a set notified_at = now()
      from listings l
     where l.id = lid and l.status = 'active' and a.notified_at is null and a.day >= current_date - 1
       and a.pass_product = l.pass_brand
       and a.user_id is distinct from l.owner_id
       and exists (select 1 from listing_days d where d.listing_id = lid and d.day = a.day and d.status = 'available')
    returning a.user_id, a.day, coalesce(nullif(l.pass_product, ''), l.pass_brand) as prod
  loop
    select email into m from auth.users where id = r.user_id;
    perform _queue_mail(r.user_id, m, to_char(r.day, 'MM/DD') || ' 有卡了',
      '你设了提醒的 ' || to_char(r.day, 'MM/DD') || ' 现在有一张 ' || r.prod || ' 可以约。' || E'\n打开 beforeitmelts 看看。');
  end loop;
end $$;

-- ========== AI 助手钥匙：只存指纹（sha256），钥匙本身只在生成时给一次 ==========
-- 给 AI 助手用的接口（查卡、管理提醒、发预约）上线时另做一个 Edge Function，用 _key_user 认人
create table if not exists api_keys (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  key_hash   text not null,
  prefix     text not null,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
alter table api_keys enable row level security;
revoke all on api_keys from anon, authenticated;

create or replace function create_api_key() returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := _me(); k text := 'bim_' || replace(gen_random_uuid()::text, '-', '') || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
begin
  insert into api_keys(user_id, key_hash, prefix) values (me, _hash(k), left(k, 8))
  on conflict (user_id) do update set key_hash = excluded.key_hash, prefix = excluded.prefix, active = true, created_at = now();
  return k;
end $$;

create or replace function my_api_key() returns jsonb
language sql stable security definer set search_path = public as $$
  select (select jsonb_build_object('prefix', prefix, 'active', active, 'created_at', created_at) from api_keys where user_id = _me())
$$;

create or replace function set_api_key_active(v boolean) returns void
language sql security definer set search_path = public as $$
  update api_keys set active = coalesce(v, false) where user_id = _me()
$$;

create or replace function _key_user(k text) returns uuid
language sql stable security definer set search_path = public as $$
  select user_id from api_keys where key_hash = _hash(k) and active
$$;

-- ========== 举报：只有管理员能看到 ==========
create table if not exists reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  listing_id  uuid references listings(id) on delete set null,
  pass_product text not null default '',
  nickname    text not null default '',
  reason      text not null,
  created_at  timestamptz not null default now()
);
alter table reports enable row level security;
revoke all on reports from anon, authenticated;

create or replace function report_listing(listing_id uuid, reason text) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := _me(); l listings;
begin
  if btrim(coalesce(reason, '')) = '' then raise exception '写一句原因吧'; end if;
  if (select count(*) from reports where reporter_id = me and created_at > now() - interval '1 day') >= 10 then raise exception '今天举报太多了，明天再来吧'; end if;
  select * into l from listings where id = report_listing.listing_id;
  if l.id is null then raise exception '找不到这张卡'; end if;
  insert into reports(reporter_id, listing_id, pass_product, nickname, reason)
  values (me, l.id, coalesce(l.pass_product, ''), coalesce(l.nickname, ''), left(btrim(reason), 300));
  delete from reports where created_at < now() - interval '1 year';
end $$;

create or replace function admin_reports(pw text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform _check_admin(pw);
  return coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'listing_id', r.listing_id, 'pass_product', r.pass_product, 'nickname', r.nickname,
      'reason', r.reason, 'created_at', r.created_at, 'reporter_email', (select email from auth.users u where u.id = r.reporter_id)) order by r.created_at desc)
    from reports r), '[]');
end $$;

create or replace function admin_close_report(pw text, report_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform _check_admin(pw);
  delete from reports where id = report_id;
end $$;

-- ========== 权限 ==========
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function create_listing(jsonb, jsonb, text),
                         my_listings(),
                         update_listing(uuid, jsonb, jsonb),
                         set_listing_status(uuid, text),
                         delete_listing(uuid),
                         book_days(uuid, date[], text),
                         my_bookings(),
                         cancel_booking(uuid, date),
                         approve_booking(uuid, date),
                         my_profile(),
                         save_profile(text, text, text, text),
                         create_api_key(),
                         my_api_key(),
                         set_api_key_active(boolean),
                         set_email_on(boolean),
                         my_alerts(),
                         add_alert(text, date),
                         delete_alert(uuid),
                         report_listing(uuid, text)
  to authenticated;
grant execute on function admin_list(text),
                         admin_create(text, jsonb, jsonb),
                         admin_update(text, uuid, jsonb, jsonb),
                         admin_set_status(text, uuid, text),
                         admin_delete(text, uuid),
                         admin_reports(text),
                         admin_close_report(text, uuid)
  to anon, authenticated;

-- ========== 最后一步 ==========
-- 把下面这行的 你的密码 换成你自己的密码（至少 8 位），单独运行一次：
-- select set_admin_password('你的密码');
