create or replace function edu.user_tier(p_uid uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with a as (
    select case when s.school_id is not null or p.seats > 1 then 'sekolah' when p.kind = 'app' then 'lisensi' else 'guru' end as tier,
           s.order_id is null as by_admin
    from edu.subscriptions s join edu.plans p on p.code = s.plan_code
    where s.starts_at <= now() and s.ends_at > now()
      and (s.user_id = p_uid or s.school_id in (select t.school_id from edu.seats t where t.user_id = p_uid))
  )
  select case
    when exists (select 1 from edu.accounts x where x.user_id = p_uid and x.suspended_at is not null) then jsonb_build_object('tier', null, 'source', null)
    when exists (select 1 from a) then jsonb_build_object(
      'tier', (select a.tier from a order by case a.tier when 'sekolah' then 0 when 'guru' then 1 else 2 end limit 1),
      'source', case when exists (select 1 from a where not a.by_admin) then 'bayar' else 'admin' end)
    when edu.user_state(p_uid) = 'trial' then jsonb_build_object('tier', 'gratis', 'source', 'gratis')
    else jsonb_build_object('tier', null, 'source', null) end
$$;

create or replace function edu.user_row(p_uid uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'user_id', u.id, 'email', lower(u.email),
    'name', left(coalesce(nullif(u.raw_user_meta_data ->> 'full_name', ''), nullif(u.raw_user_meta_data ->> 'name', ''), ''), 80),
    'provider', coalesce(u.raw_app_meta_data ->> 'provider', 'email'),
    'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at,
    'state', edu.user_state(u.id),
    'tier', x.t ->> 'tier', 'source', x.t ->> 'source',
    'plan_name', (select p.name from edu.subscriptions s join edu.plans p on p.code = s.plan_code
                  where s.ends_at > now() and (s.user_id = u.id or s.school_id in (select t.school_id from edu.seats t where t.user_id = u.id))
                  order by s.ends_at desc limit 1),
    'valid_until', (select max(s.ends_at) from edu.subscriptions s
                    where s.user_id = u.id or s.school_id in (select t.school_id from edu.seats t where t.user_id = u.id)),
    'classes', (select count(*) from public.classes c where c.user_id = u.id),
    'students', (select count(*) from public.students s where s.user_id = u.id),
    'paid_total', (select coalesce(sum(o.total_amount), 0) from edu.orders o where o.user_id = u.id and o.status = 'paid'),
    'sadira', coalesce((select case when p.role = 'super_admin' then 'admin' else p.account_status end
                        from sadira.profiles p where p.user_id = u.id
                          and (p.role = 'super_admin' or p.account_status <> 'pending'
                               or exists (select 1 from sadira.teacher_registrations r where r.user_id = u.id))), 'none'),
    'schools', (select string_agg(s.name, '; ' order by s.name) from edu.schools s
                where s.owner_id = u.id or s.id in (select t.school_id from edu.seats t where t.user_id = u.id)),
    'sadira_free_used', (select count(*) from sadira.free_uses f where f.user_id = u.id))
  from auth.users u cross join lateral (select edu.user_tier(u.id) as t) x where u.id = p_uid
$$;

create or replace function public.server_edu_users(p_actor_email text, p_action text, p_args jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  a jsonb := coalesce(p_args, '{}'::jsonb);
  q text := btrim(coalesce(a ->> 'q', ''));
  f text := coalesce(nullif(a ->> 'state', ''), 'all');
  pg integer := coalesce((a ->> 'page')::integer, 0);
  lim integer := 50;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Akses server ditolak.' using errcode = '42501';
  end if;
  if char_length(coalesce(p_actor_email, '')) > 200 or coalesce(p_actor_email, '') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Identitas admin tidak valid.' using errcode = '22023';
  end if;
  if char_length(q) > 100 or f not in ('all', 'pending', 'trial', 'rejected', 'paid', 'ended', 'free', 'suspended', 'sadira', 'guru', 'sekolah', 'lisensi', 'akses_admin')
     or pg not between 0 and 1000 then
    raise exception 'Filter tidak valid.' using errcode = '22023';
  end if;
  if p_action = 'list' then
    return (with base as (
        select u.* from auth.users u
        where (q = '' or lower(u.email) like lower(edu.like_q(q))
               or coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', '') ilike edu.like_q(q)
               or u.id in (select s.owner_id from edu.schools s where s.name ilike edu.like_q(q)
                           union select t.user_id from edu.seats t join edu.schools s on s.id = t.school_id where s.name ilike edu.like_q(q)))
          and (f = 'all'
               or (f = 'sadira' and exists (select 1 from sadira.profiles p where p.user_id = u.id
                                             and (p.role = 'super_admin' or p.account_status <> 'pending'
                                                  or exists (select 1 from sadira.teacher_registrations r where r.user_id = u.id))))
               or (f in ('guru', 'sekolah', 'lisensi') and edu.user_tier(u.id) ->> 'tier' = f)
               or (f = 'akses_admin' and edu.user_tier(u.id) ->> 'source' = 'admin')
               or (f in ('pending', 'trial', 'rejected', 'paid', 'ended', 'free', 'suspended') and edu.user_state(u.id) = f))),
      page as (select * from base order by created_at desc, id limit lim offset pg * lim)
      select jsonb_build_object(
        'total', (select count(*) from base), 'page', pg, 'limit', lim,
        'counts', (select coalesce(jsonb_object_agg(st, n), '{}'::jsonb)
                   from (select edu.user_state(u.id) st, count(*) n from auth.users u group by 1) x),
        'all', (select count(*) from auth.users),
        'tiers', (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (
                    select edu.user_tier(u.id) ->> 'tier' k, count(*) n from auth.users u group by 1
                    union all
                    select 'akses_admin', count(*) from auth.users u where edu.user_tier(u.id) ->> 'source' = 'admin') y where k is not null),
        'rows', coalesce((select jsonb_agg(edu.user_row(p.id) order by p.created_at desc, p.id) from page p), '[]'::jsonb)));
  elsif p_action = 'export' then
    return coalesce((select jsonb_agg(edu.user_row(u.id) order by u.created_at desc)
      from (select id, created_at from auth.users order by created_at desc limit 10000) u), '[]'::jsonb);
  end if;
  raise exception 'Aksi tidak dikenal.' using errcode = '22023';
end;
$$;

revoke all on function edu.user_tier(uuid) from public, anon, authenticated;
revoke all on function edu.user_row(uuid) from public, anon, authenticated;
revoke all on function public.server_edu_users(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_edu_users(text, text, jsonb) to service_role;
