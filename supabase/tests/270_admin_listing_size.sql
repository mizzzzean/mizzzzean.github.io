-- admin_set_listing_size (migration 202612091400_admin_listing_size.sql).
select set_config('t.adm', tests.new_user('size-admin@example.test')::text, true);
select set_config('t.own', tests.new_user('size-holder@example.test')::text, true);
insert into admins(user_id) values (current_setting('t.adm')::uuid) on conflict do nothing;

select tests.as_user(current_setting('t.own')::uuid);
select set_config('t.l', create_listing('{"pass_brand":"ski","nickname":"Holder","wechat":"wx_holder"}'::jsonb,
                                        jsonb_build_array(jsonb_build_object('day', current_date + 4)), '')::text, true);
select tests.throws($$select admin_set_listing_size(null, current_setting('t.l')::uuid, '170')$$, '只有管理员账号', 'non-admin cannot set size through the admin function');

select tests.as_user(current_setting('t.adm')::uuid);
select admin_set_listing_size(null, current_setting('t.l')::uuid, ' 170 ');
select tests.ok((select size from public_listings where id = current_setting('t.l')::uuid) = '170', 'admin sets size on someone else''s listing (trimmed)');
select tests.throws($$select admin_set_listing_size(null, current_setting('t.l')::uuid, repeat('x', 21))$$, '尺码太长了', 'over 20 characters refused');
select tests.throws($$select admin_set_listing_size(null, gen_random_uuid(), 'M')$$, '找不到这件东西', 'unknown listing refused');
select admin_set_listing_size(null, current_setting('t.l')::uuid, '');
select tests.ok((select size from public_listings where id = current_setting('t.l')::uuid) is null, 'empty clears it');

select tests.as_anon();
select tests.throws($$select admin_set_listing_size(null, current_setting('t.l')::uuid, 'M')$$, 'permission denied', 'anon cannot call it');
