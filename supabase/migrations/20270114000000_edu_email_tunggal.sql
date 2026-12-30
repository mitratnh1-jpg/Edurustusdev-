create or replace function edu.email_sekolah(p_email text, p_confirmed timestamptz) returns boolean
language sql immutable set search_path = '' as $$
  select p_confirmed is not null and coalesce(lower(btrim(p_email)), '') ~ '^[^[:space:]@]+@(([a-z0-9-]+\.)+sch\.id|([a-z0-9-]+\.)*belajar\.id)$'
$$;
revoke all on function edu.email_sekolah(text, timestamptz) from public, anon, authenticated;

create or replace function edu.alasan_sekolah(p_email text) returns text
language sql immutable set search_path = '' as $$
  select case when lower(btrim(p_email)) like '%sch.id' then 'Email sekolah sch.id terverifikasi' else 'Email belajar.id terverifikasi' end
$$;
revoke all on function edu.alasan_sekolah(text) from public, anon, authenticated;

create table if not exists edu.email_pemilik (
  sidik text primary key check (sidik ~ '^[0-9a-f]{64}$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now()
);
create index if not exists email_pemilik_user_idx on edu.email_pemilik (user_id);
alter table edu.email_pemilik enable row level security;
revoke all on edu.email_pemilik from public, anon, authenticated;

insert into edu.email_pemilik (sidik, user_id)
select edu.email_sidik(u.email), u.id from auth.users u
where u.email_confirmed_at is not null and edu.email_sidik(u.email) is not null
order by exists (select 1 from edu.subscriptions s where s.user_id = u.id) desc, u.created_at, u.id
on conflict (sidik) do nothing;

create or replace function edu.email_tunggal() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  sd text;
  pemilik uuid;
begin
  if tg_op = 'UPDATE' and new.email is not distinct from old.email and new.email_confirmed_at is not distinct from old.email_confirmed_at then
    return null;
  end if;
  sd := edu.email_sidik(new.email);
  if new.email_confirmed_at is null or sd is null then
    return null;
  end if;
  insert into edu.email_pemilik (sidik, user_id) values (sd, new.id) on conflict (sidik) do nothing;
  select p.user_id into pemilik from edu.email_pemilik p where p.sidik = sd;
  if pemilik is distinct from new.id then
    raise exception 'Email ini sudah dipakai akun lain.' using errcode = '42501';
  end if;
  return null;
end;
$$;
revoke all on function edu.email_tunggal() from public, anon, authenticated;
drop trigger if exists edu_email_tunggal on auth.users;
create trigger edu_email_tunggal after insert or update of email, email_confirmed_at on auth.users
  for each row execute function edu.email_tunggal();

create or replace function edu.setuju_sekolah() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if edu.email_sekolah(new.email, new.email_confirmed_at) then
    insert into edu.trial_reviews (user_id, status, actor, reason, at)
    values (new.id, 'approved', 'otomatis', edu.alasan_sekolah(new.email), now())
    on conflict (user_id) do nothing;
    if found then
      insert into edu.audit (actor, action, user_id, detail)
      values ('otomatis', 'trial_approve', new.id, jsonb_build_object('reason', edu.alasan_sekolah(new.email)));
    end if;
  end if;
  return new;
end;
$$;
revoke all on function edu.setuju_sekolah() from public, anon, authenticated;

with baru as (
  insert into edu.trial_reviews (user_id, status, actor, reason, at)
  select u.id, 'approved', 'otomatis', edu.alasan_sekolah(u.email), now()
  from auth.users u join edu.email_pemilik p on p.user_id = u.id and p.sidik = edu.email_sidik(u.email)
  where edu.email_sekolah(u.email, u.email_confirmed_at)
    and not exists (select 1 from edu.subscriptions s where s.user_id = u.id)
    and not exists (select 1 from edu.seats t where t.user_id = u.id)
  on conflict (user_id) do nothing
  returning user_id, reason
)
insert into edu.audit (actor, action, user_id, detail)
select 'otomatis', 'trial_approve', b.user_id, jsonb_build_object('reason', b.reason) from baru b;

create or replace function public.server_edu_trial(p_actor_email text, p_action text, p_args jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  a jsonb := coalesce(p_args, '{}'::jsonb);
  actor text := lower(btrim(coalesce(p_actor_email, '')));
  why text;
  uid uuid;
  ck text;
  val integer;
  before jsonb;
  cur integer;
  amt integer;
  keys text[] := array['trial_on', 'trial_approval', 'trial_students', 'trial_submissions', 'trial_docs', 'trial_mb',
                       'trial_cap_classes', 'trial_month_attendance_sessions', 'trial_month_journals', 'trial_month_finances'];
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Akses server ditolak.' using errcode = '42501';
  end if;
  if char_length(actor) > 200 or actor !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Identitas admin tidak valid.' using errcode = '22023';
  end if;
  if p_action = 'stats' then
    return jsonb_build_object(
      'cfg', edu.trial_cfg(),
      'accounts', (select count(*) from auth.users u where not exists (select 1 from edu.subscriptions s where s.user_id = u.id)
                     and not exists (select 1 from edu.seats t where t.user_id = u.id)
                     and not exists (select 1 from edu.accounts x where x.user_id = u.id and x.suspended_at is not null)),
      'with_students', (select count(*) from edu.student_quota q where edu.entitlement(q.user_id) ->> 'plan' = 'trial'),
      'students_full', (select count(*) from edu.student_quota q
                          where q.used >= coalesce((select v from edu.meta where k = 'trial_students'), 60)
                            and edu.entitlement(q.user_id) ->> 'plan' = 'trial'),
      'students_total', (select coalesce(sum(q.used), 0) from edu.student_quota q where edu.entitlement(q.user_id) ->> 'plan' = 'trial'),
      'sessions_month', (select count(*) from public.attendance_sessions s join edu.student_quota q on q.user_id = s.user_id
                           where s.created_at >= edu.month_start() and edu.entitlement(q.user_id) ->> 'plan' = 'trial'),
      'records_total', (select count(*) from public.attendance_records r join public.attendance_sessions s on s.id = r.session_id
                          join edu.student_quota q on q.user_id = s.user_id where edu.entitlement(q.user_id) ->> 'plan' = 'trial'),
      'unverified', (select count(*) from auth.users x where x.email_confirmed_at is null and not exists (select 1 from edu.trial_reviews r where r.user_id = x.id)),
      'pending', (select count(*) from auth.users x
                    where x.email_confirmed_at is not null
                      and not exists (select 1 from edu.trial_reviews r where r.user_id = x.id)
                      and not exists (select 1 from edu.subscriptions s where s.user_id = x.id)
                      and not exists (select 1 from edu.seats t where t.user_id = x.id)
                      and not exists (select 1 from edu.accounts c where c.user_id = x.id and c.suspended_at is not null)),
      'converted', (select count(distinct s.user_id) from edu.subscriptions s join edu.student_quota q on q.user_id = s.user_id where s.order_id is not null));
  elsif p_action = 'cfg_set' then
    why := edu.need_reason(a);
    ck := a ->> 'key';
    if not (ck = any (keys)) then
      raise exception 'Pengaturan tidak dikenal.' using errcode = '22023';
    end if;
    val := (a ->> 'value')::integer;
    if val is null or val < 0 or (ck in ('trial_on', 'trial_approval') and val > 1) or val > 100000 then
      raise exception 'Nilai tidak valid.' using errcode = '22023';
    end if;
    select to_jsonb(m.v) into before from edu.meta m where m.k = ck;
    insert into edu.meta as m (k, v) values (ck, val) on conflict (k) do update set v = excluded.v;
    insert into edu.audit (actor, action, detail) values (actor, 'trial_cfg', jsonb_build_object('key', ck, 'before', before, 'after', val, 'reason', why));
    return jsonb_build_object('ok', true, 'key', ck, 'value', val);
  elsif p_action = 'pending' then
    return jsonb_build_object('users', coalesce((select jsonb_agg(jsonb_build_object('user_id', u.id, 'email', lower(u.email),
        'name', left(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', ''), 80),
        'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at) order by u.created_at desc)
      from (select * from auth.users x
            where x.email_confirmed_at is not null
              and not exists (select 1 from edu.trial_reviews r where r.user_id = x.id)
              and not exists (select 1 from edu.subscriptions s where s.user_id = x.id)
              and not exists (select 1 from edu.seats t where t.user_id = x.id)
              and not exists (select 1 from edu.accounts c where c.user_id = x.id and c.suspended_at is not null)
            order by x.created_at desc limit 100) u), '[]'::jsonb));
  elsif p_action = 'approve' or p_action = 'reject' then
    uid := (a ->> 'user_id')::uuid;
    if not exists (select 1 from auth.users where id = uid) then
      raise exception 'Akun tidak ditemukan.';
    end if;
    why := case when p_action = 'reject' then edu.need_reason(a) else nullif(left(btrim(coalesce(a ->> 'reason', '')), 300), '') end;
    select to_jsonb(r.status) into before from edu.trial_reviews r where r.user_id = uid;
    insert into edu.trial_reviews as r (user_id, status, actor, reason, at)
    values (uid, case when p_action = 'approve' then 'approved' else 'rejected' end, actor, why, now())
    on conflict (user_id) do update set status = excluded.status, actor = excluded.actor, reason = excluded.reason, at = excluded.at;
    insert into edu.audit (actor, action, user_id, detail) values (actor, 'trial_' || p_action, uid,
      jsonb_build_object('before', before, 'reason', why));
    return jsonb_build_object('ok', true, 'status', case when p_action = 'approve' then 'approved' else 'rejected' end, 'users', jsonb_build_array(uid));
  elsif p_action = 'usage' or p_action = 'restore' then
    uid := (a ->> 'user_id')::uuid;
    if not exists (select 1 from auth.users where id = uid) then
      raise exception 'Akun tidak ditemukan.';
    end if;
    if p_action = 'usage' then
      return jsonb_build_object('students_used', edu.students_used(uid),
        'review', (select jsonb_build_object('status', r.status, 'actor', r.actor, 'reason', r.reason, 'at', r.at) from edu.trial_reviews r where r.user_id = uid),
        'students_now', (select count(*) from public.students where user_id = uid),
        'trial', coalesce((edu.entitlement(uid) ->> 'trial')::boolean, false),
        'activity', edu.trial_activity(uid) || jsonb_build_object(
          'attendance_sessions_total', (select count(*) from public.attendance_sessions where user_id = uid),
          'attendance_records_total', (select count(*) from public.attendance_records r join public.attendance_sessions s on s.id = r.session_id where s.user_id = uid),
          'grades_total', (select count(*) from public.grades where user_id = uid),
          'journals_total', (select count(*) from public.journals where user_id = uid),
          'finances_total', (select count(*) from public.finances where user_id = uid)),
        'log', coalesce((select jsonb_agg(jsonb_build_object('app', l.app, 'delta', l.delta, 'at', l.at) order by l.at desc)
                 from (select * from edu.student_quota_log where user_id = uid order by at desc limit 20) l), '[]'::jsonb));
    end if;
    why := edu.need_reason(a);
    amt := (a ->> 'amount')::integer;
    if amt is null or amt < 1 or amt > 1000 then
      raise exception 'Jumlah pemulihan 1–1000.' using errcode = '22023';
    end if;
    cur := edu.students_used(uid);
    insert into edu.student_quota (user_id, used) values (uid, cur) on conflict (user_id) do nothing;
    update edu.student_quota set used = greatest(0, used - amt), updated_at = now() where user_id = uid
      returning used into val;
    insert into edu.student_quota_log (user_id, app, delta) values (uid, 'admin', val - cur);
    insert into edu.audit (actor, action, user_id, detail) values (actor, 'trial_restore', uid, jsonb_build_object('before', cur, 'after', val, 'amount', amt, 'reason', why));
    return jsonb_build_object('ok', true, 'students_used', val, 'users', jsonb_build_array(uid));
  end if;
  raise exception 'Aksi tidak dikenal.' using errcode = '22023';
end;
$$;
revoke all on function public.server_edu_trial(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_edu_trial(text, text, jsonb) to service_role;
