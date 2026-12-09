-- listings.size + set_listing_size (migration 202612090640_listing_size.sql).
select set_config('t.u1', tests.new_user('size-owner@example.test')::text, true);
select set_config('t.u2', tests.new_user('size-other@example.test')::text, true);

select tests.as_user(current_setting('t.u1')::uuid);
select set_config('t.l1', create_listing('{"pass_brand":"snowboard","nickname":"Owner","wechat":"wx_owner"}'::jsonb,
                                         jsonb_build_array(jsonb_build_object('day', current_date + 3)), '')::text, true);

-- Owner sets a size; it shows in both views.
select set_listing_size(current_setting('t.l1')::uuid, '  155 ');
select tests.ok((select size from public_listings where id = current_setting('t.l1')::uuid) = '155', 'owner sets size (trimmed), public_listings shows it');
select tests.ok((select (my_listings()->0->>'size')) = '155', 'my_listings includes size');
select tests.as_anon();
select tests.ok((select size from guest_listings where id = current_setting('t.l1')::uuid) = '155', 'guest_listings shows size');
select tests.throws($$select set_listing_size(current_setting('t.l1')::uuid, 'M')$$, 'permission denied', 'anon cannot call set_listing_size');

-- Someone else cannot change it.
select tests.as_user(current_setting('t.u2')::uuid);
select tests.throws($$select set_listing_size(current_setting('t.l1')::uuid, 'XL')$$, '找不到这件东西', 'non-owner cannot set size');

-- Owner: too long is refused, empty clears it.
select tests.as_user(current_setting('t.u1')::uuid);
select tests.throws($$select set_listing_size(current_setting('t.l1')::uuid, repeat('x', 21))$$, '尺码太长了', 'size over 20 characters refused');
select set_listing_size(current_setting('t.l1')::uuid, '');
select tests.ok((select size from public_listings where id = current_setting('t.l1')::uuid) is null, 'empty size clears it');

-- Views keep their access rules.
select tests.as_anon();
select tests.throws('select * from public_listings', 'permission denied', 'anon still cannot read public_listings');
