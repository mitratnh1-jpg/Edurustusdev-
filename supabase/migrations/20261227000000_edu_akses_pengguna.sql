insert into edu.meta (k, v) values ('sadira_free', 1) on conflict (k) do nothing;

create table if not exists sadira.free_uses (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  school_id uuid not null references sadira.schools (id) on delete cascade,
  session_id uuid not null unique,
  created_at timestamptz not null default now()
);
create index if not exists sadira_free_uses_user_idx on sadira.free_uses (user_id);
alter table sadira.free_uses enable row level security;
revoke all on table sadira.free_uses from public, anon, authenticated;

create or replace function sadira.free_left(p_uid uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select greatest(0, coalesce((select v from edu.meta where k = 'sadira_free'), 1)::integer
                     - (select count(*) from sadira.free_uses f where f.user_id = p_uid)::integer)
$$;

create or replace function public.teacher_billing() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not sadira.is_active_teacher() then
    raise exception 'Akun guru belum aktif.' using errcode = '42501';
  end if;
  perform sadira.expire_orders();
  return jsonb_build_object(
    'unit_price', sadira.price_per_use(),
    'free_left', sadira.free_left(auth.uid()),
    'schools', coalesce((
      select jsonb_agg(jsonb_build_object('school_id', s.id, 'name', s.name, 'balance', sadira.balance(s.id)) order by s.name)
      from sadira.schools s where s.id in (select sadira.teacher_schools())), '[]'::jsonb),
    'orders', coalesce((
      select jsonb_agg(sadira.order_json(o) || jsonb_build_object('school_name', s.name, 'mine', o.requested_by = auth.uid()) order by o.created_at desc)
      from sadira.payment_orders o
      join sadira.schools s on s.id = o.school_id
      where o.id in (select x.id from sadira.payment_orders x
                     where x.school_id in (select sadira.teacher_schools())
                     order by x.created_at desc limit 20)), '[]'::jsonb));
end;
$$;

create or replace function public.teacher_session_create(p_class_id uuid, p_session_date date, p_hours integer, p_max_tickets integer, p_idempotency_key text)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  c sadira.classes;
  existing sadira.queue_sessions;
  code text := sadira.random_code(12);
  sid uuid;
  exp timestamptz;
  free boolean;
begin
  if coalesce(p_idempotency_key, '') !~ '^[A-Za-z0-9-]{16,64}$' then
    raise exception 'Kunci permintaan tidak valid. Muat ulang halaman.';
  end if;
  select * into existing from sadira.queue_sessions where created_by = auth.uid() and create_key = p_idempotency_key;
  if found then
    return jsonb_build_object('ok', true, 'session_id', existing.id, 'expires_at', existing.expires_at, 'replayed', true,
      'balance', sadira.balance(existing.school_id), 'free_left', sadira.free_left(auth.uid()));
  end if;
  if not sadira.can_manage_class(p_class_id) then
    raise exception 'Kelas tidak ditemukan atau bukan kelas yang ditugaskan.' using errcode = '42501';
  end if;
  if p_session_date is null or p_session_date < sadira.today() or p_session_date > sadira.today() + 60 then
    raise exception 'Tanggal sesi tidak valid.';
  end if;
  if coalesce(p_hours, 0) not between 1 and 24 then
    raise exception 'Masa berlaku sesi harus 1–24 jam.';
  end if;
  if coalesce(p_max_tickets, 0) not between 1 and 2000 then
    raise exception 'Kuota tiket harus 1–2000.';
  end if;
  select * into c from sadira.classes where id = p_class_id;
  perform pg_advisory_xact_lock(hashtextextended('sadira-free:' || auth.uid()::text, 0));
  perform sadira.lock_wallet(c.school_id);
  select * into existing from sadira.queue_sessions where created_by = auth.uid() and create_key = p_idempotency_key;
  if found then
    return jsonb_build_object('ok', true, 'session_id', existing.id, 'expires_at', existing.expires_at, 'replayed', true,
      'balance', sadira.balance(existing.school_id), 'free_left', sadira.free_left(auth.uid()));
  end if;
  free := sadira.free_left(auth.uid()) > 0;
  if not free and sadira.balance(c.school_id) < 1 then
    raise exception 'Kuota penggunaan sekolah habis. Beli kuota di bagian Kuota dan pembayaran.';
  end if;
  exp := greatest(now(), p_session_date::timestamp at time zone 'Asia/Jakarta') + make_interval(hours => p_hours);
  insert into sadira.queue_sessions (school_id, class_id, session_date, status, event_code_hash, expires_at, max_tickets, created_by, create_key)
  values (c.school_id, c.id, p_session_date, 'open', sadira.sha(code), exp, p_max_tickets, auth.uid(), p_idempotency_key)
  returning id into sid;
  if free then
    insert into sadira.free_uses (user_id, school_id, session_id) values (auth.uid(), c.school_id, sid);
  else
    insert into sadira.credit_ledger (school_id, delta, kind, session_id, actor_user_id)
    values (c.school_id, -1, 'use', sid, auth.uid());
  end if;
  insert into sadira.queue_session_codes (session_id, event_code) values (sid, code);
  insert into sadira.queue_events (session_id, event_type, actor_user_id) values (sid, 'session_open', auth.uid());
  return jsonb_build_object('ok', true, 'session_id', sid, 'code', code, 'expires_at', exp, 'replayed', false, 'free', free,
    'balance', sadira.balance(c.school_id), 'free_left', sadira.free_left(auth.uid()));
end;
$$;

create or replace function edu.user_state(p_uid uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when exists (select 1 from edu.accounts a where a.user_id = p_uid and a.suspended_at is not null) then 'suspended'
    when exists (select 1 from edu.subscriptions s where s.starts_at <= now() and s.ends_at > now()
                 and (s.user_id = p_uid or s.school_id in (select t.school_id from edu.seats t where t.user_id = p_uid))) then 'paid'
    when exists (select 1 from edu.subscriptions s where s.user_id = p_uid
                 or s.school_id in (select t.school_id from edu.seats t where t.user_id = p_uid)) then 'ended'
    when exists (select 1 from edu.trial_reviews r where r.user_id = p_uid and r.status = 'rejected') then 'rejected'
    when coalesce((select v from edu.meta where k = 'trial_on'), 0) = 0 then 'free'
    when exists (select 1 from edu.trial_reviews r where r.user_id = p_uid and r.status = 'approved')
      or coalesce((select v from edu.meta where k = 'trial_approval'), 0) = 0 then 'trial'
    else 'pending' end
$$;

create or replace function edu.user_row(p_uid uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'user_id', u.id, 'email', lower(u.email),
    'name', left(coalesce(nullif(u.raw_user_meta_data ->> 'full_name', ''), nullif(u.raw_user_meta_data ->> 'name', ''), ''), 80),
    'provider', coalesce(u.raw_app_meta_data ->> 'provider', 'email'),
    'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at,
    'state', edu.user_state(u.id),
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
  from auth.users u where u.id = p_uid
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
  if char_length(q) > 100 or f not in ('all', 'pending', 'trial', 'rejected', 'paid', 'ended', 'free', 'suspended', 'sadira')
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
               or (f <> 'sadira' and edu.user_state(u.id) = f))),
      page as (select * from base order by created_at desc, id limit lim offset pg * lim)
      select jsonb_build_object(
        'total', (select count(*) from base), 'page', pg, 'limit', lim,
        'counts', (select coalesce(jsonb_object_agg(st, n), '{}'::jsonb)
                   from (select edu.user_state(u.id) st, count(*) n from auth.users u group by 1) x),
        'all', (select count(*) from auth.users),
        'rows', coalesce((select jsonb_agg(edu.user_row(p.id) order by p.created_at desc, p.id) from page p), '[]'::jsonb)));
  elsif p_action = 'export' then
    return coalesce((select jsonb_agg(edu.user_row(u.id) order by u.created_at desc)
      from (select id, created_at from auth.users order by created_at desc limit 10000) u), '[]'::jsonb);
  end if;
  raise exception 'Aksi tidak dikenal.' using errcode = '22023';
end;
$$;

revoke all on function sadira.free_left(uuid) from public, anon, authenticated;
revoke all on function edu.user_state(uuid) from public, anon, authenticated;
revoke all on function edu.user_row(uuid) from public, anon, authenticated;
revoke all on function public.server_edu_users(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_edu_users(text, text, jsonb) to service_role;
revoke all on function public.teacher_billing() from public, anon;
revoke all on function public.teacher_session_create(uuid, date, integer, integer, text) from public, anon;
grant execute on function public.teacher_billing() to authenticated;
grant execute on function public.teacher_session_create(uuid, date, integer, integer, text) to authenticated;
