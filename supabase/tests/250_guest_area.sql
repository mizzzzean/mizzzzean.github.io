-- 202612091100_guest_area.sql: guests see only the first 3 ZIP digits as `area`.
select set_config('t.u1', tests.new_user('lender@example.test')::text, true);
select tests.as_user(current_setting('t.u1')::uuid);
select set_config('t.l1', create_listing('{"pass_brand":"snowboard","nickname":"A","wechat":"a","city":"Denver 80202"}'::jsonb,
  jsonb_build_array(jsonb_build_object('day', current_date + 2)), '')::text, true);
select set_config('t.l2', create_listing('{"pass_brand":"ski","nickname":"B","wechat":"b","city":"西雅图98105"}'::jsonb,
  jsonb_build_array(jsonb_build_object('day', current_date + 2)), '')::text, true);
select set_config('t.l3', create_listing('{"pass_brand":"goggles","nickname":"C","wechat":"c","city":"1234 Main St"}'::jsonb,
  jsonb_build_array(jsonb_build_object('day', current_date + 2)), '')::text, true);
select set_config('t.l4', create_listing('{"pass_brand":"pants","nickname":"D","wechat":"d","city":"Seattle WA 98105-1234"}'::jsonb,
  jsonb_build_array(jsonb_build_object('day', current_date + 2)), '')::text, true);

select tests.as_anon();
select tests.ok((select area from guest_listings where id = current_setting('t.l1')::uuid) = '802', 'Denver 80202 → 802');
select tests.ok((select area from guest_listings where id = current_setting('t.l2')::uuid) = '981', '西雅图98105 → 981');
select tests.ok((select area from guest_listings where id = current_setting('t.l3')::uuid) is null, '1234 Main St → null');
select tests.ok((select area from guest_listings where id = current_setting('t.l4')::uuid) = '981', 'ZIP+4 → 981');
-- still nothing private for guests
select tests.ok(not exists (select 1 from information_schema.columns where table_name = 'guest_listings'
  and column_name in ('city','nickname','price','wechat','instagram','xhs','owner_id')), 'guest view has no city, name, price or contacts');
select tests.throws('select city from listings', 'permission denied', 'guests still cannot read listings');
