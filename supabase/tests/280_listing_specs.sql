-- listings.specs / item_icon (migration 202612091500_listing_specs.sql).
select set_config('t.o', tests.new_user('specs-owner@example.test')::text, true);
select set_config('t.x', tests.new_user('specs-other@example.test')::text, true);
select set_config('t.a', tests.new_user('specs-admin@example.test')::text, true);
insert into admins(user_id) values (current_setting('t.a')::uuid) on conflict do nothing;

select tests.as_user(current_setting('t.o')::uuid);
select set_config('t.b', create_listing('{"pass_brand":"snowboard","nickname":"O","wechat":"wx_o"}'::jsonb, jsonb_build_array(jsonb_build_object('day', current_date + 3)), '')::text, true);
select set_config('t.h', create_listing('{"pass_brand":"other","pass_product":"头盔","nickname":"O","wechat":"wx_o"}'::jsonb, jsonb_build_array(jsonb_build_object('day', current_date + 3)), '')::text, true);

-- Owner sets board specs; strings are trimmed, empty values dropped; item_icon ignored for non-other.
select set_listing_specs(current_setting('t.b')::uuid, '{"len":155,"bind":" M ","stance":"","foot":"regular"}'::jsonb, 'helmet');
select tests.ok((select (x->'specs') = '{"len":155,"bind":"M","foot":"regular"}'::jsonb and x->>'item_icon' is null
                 from jsonb_array_elements(listing_specs(array[current_setting('t.b')::uuid])) x), 'board specs cleaned, no icon on a board');
select tests.ok((select (my_listings()->0) ? 'specs'), 'my_listings includes specs');
select tests.throws($$select set_listing_specs(current_setting('t.b')::uuid, '{"din":7}'::jsonb)$$, '没有「din」', 'a ski key on a board is refused');
select tests.throws($$select set_listing_specs(current_setting('t.b')::uuid, jsonb_build_object('bind', repeat('x', 21)))$$, '太长', 'long value refused');
select tests.throws($$select set_listing_specs(current_setting('t.b')::uuid, '[1]'::jsonb)$$, '格式不对', 'non-object refused');

-- 其他物品 with the helmet icon takes a size; a bad icon key is refused.
select set_listing_specs(current_setting('t.h')::uuid, '{"size":"57 cm"}'::jsonb, 'helmet');
select tests.ok((select x->>'item_icon' = 'helmet' and x->'specs'->>'size' = '57 cm' from jsonb_array_elements(listing_specs(array[current_setting('t.h')::uuid])) x), 'helmet icon + size saved');
select tests.throws($$select set_listing_specs(current_setting('t.h')::uuid, '{}'::jsonb, 'Bad Icon!')$$, '物品头像不对', 'bad icon key refused');

-- Someone else: refused; guests can read specs of active listings.
select tests.as_user(current_setting('t.x')::uuid);
select tests.throws($$select set_listing_specs(current_setting('t.b')::uuid, '{"len":150}'::jsonb)$$, '找不到这件东西', 'non-owner refused');
select tests.throws($$select admin_set_listing_specs(null, current_setting('t.b')::uuid, '{"len":150}'::jsonb)$$, '只有管理员账号', 'non-admin refused on the admin function');
select tests.as_anon();
select tests.ok(jsonb_array_length(listing_specs(array[current_setting('t.b')::uuid, current_setting('t.h')::uuid])) = 2, 'guests can read specs of active listings');
select tests.throws($$select set_listing_specs(current_setting('t.b')::uuid, '{}'::jsonb)$$, 'permission denied', 'anon cannot set specs');

-- Admin sets specs on someone else's listing.
select tests.as_user(current_setting('t.a')::uuid);
select admin_set_listing_specs(null, current_setting('t.b')::uuid, '{"len":158,"bind":"L"}'::jsonb);
select tests.ok((select x->'specs'->>'len' = '158' from jsonb_array_elements(listing_specs(array[current_setting('t.b')::uuid])) x), 'admin sets specs');
