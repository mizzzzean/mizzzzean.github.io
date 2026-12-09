create or replace function admin_users(pw text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform _check_admin(pw);
  return coalesce((select jsonb_agg(jsonb_build_object('email', u.email, 'name', coalesce(p.name, ''),
      'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at,
      'google', coalesce(u.raw_app_meta_data->'providers' ? 'google', false),
      'passes', (select count(*) from listings l where l.owner_id = u.id),
      'bookings', (select count(*) from listing_days d where d.booked_by = u.id and d.status in ('pending', 'booked'))) order by u.created_at desc)
    from auth.users u left join profiles p on p.user_id = u.id), '[]');
end $$;

revoke all on function admin_users(text) from public;
grant execute on function admin_users(text) to anon, authenticated;
notify pgrst, 'reload schema';
select count(*) as users from auth.users;