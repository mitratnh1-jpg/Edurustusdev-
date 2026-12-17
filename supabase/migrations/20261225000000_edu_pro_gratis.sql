insert into edu.meta (k, v) values
  ('trial_on', 1), ('trial_students', 60), ('trial_submissions', 120), ('trial_docs', 2), ('trial_mb', 20),
  ('trial_cap_classes', 2), ('trial_month_attendance_sessions', 40), ('trial_month_journals', 20), ('trial_month_finances', 50)
on conflict (k) do nothing;

create or replace function edu.trial_cfg() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from edu.meta where k like 'trial\_%'
$$;

create or replace function edu.entitlement(p_uid uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  e jsonb;
  le timestamptz;
  c jsonb;
begin
  if exists (select 1 from edu.accounts where user_id = p_uid and suspended_at is not null) then
    return jsonb_build_object('status', 'none', 'plan', null, 'features', '[]'::jsonb, 'docs_limit', 0, 'storage_mb', 0,
      'submissions_month', 0, 'provisional', false, 'items', '[]'::jsonb, 'suspended', true);
  end if;
  e := edu.ent_base(p_uid);
  if e ->> 'status' = 'active' then
    return e;
  end if;
  le := edu.last_end(p_uid);
  if le is not null then
    if le + interval '120 days' > now() then
      e := e || jsonb_build_object('delete_at', le + interval '120 days');
    end if;
    return e;
  end if;
  c := edu.trial_cfg();
  if coalesce((c ->> 'trial_on')::integer, 0) = 1 and exists (select 1 from auth.users u where u.id = p_uid) then
    return jsonb_build_object('status', 'active', 'plan', 'trial', 'plan_name', 'PRO Gratis',
      'features', to_jsonb(edu.expand(array['studio', 'hadir'])),
      'docs_limit', coalesce((c ->> 'trial_docs')::integer, 2),
      'storage_mb', coalesce((c ->> 'trial_mb')::integer, 20),
      'submissions_month', coalesce((c ->> 'trial_submissions')::integer, 120),
      'provisional', false, 'items', '[]'::jsonb, 'trial', true,
      'trial_students', coalesce((c ->> 'trial_students')::integer, 60));
  end if;
  return e;
end;
$$;

create table if not exists edu.student_quota (
  user_id uuid primary key references auth.users (id) on delete cascade,
  used integer not null default 0 check (used >= 0),
  updated_at timestamptz not null default now()
);
create table if not exists edu.student_quota_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  app text not null check (char_length(app) <= 40),
  delta integer not null,
  at timestamptz not null default now()
);
create index if not exists edu_student_quota_log_user_idx on edu.student_quota_log (user_id, at desc);
alter table edu.student_quota enable row level security;
alter table edu.student_quota_log enable row level security;
revoke all on edu.student_quota, edu.student_quota_log from public, anon, authenticated;

create or replace function edu.students_used(p_uid uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce((select used from edu.student_quota where user_id = p_uid),
                  (select count(*)::integer from public.students where user_id = p_uid))
$$;

create or replace function edu.student_quota_take(p_uid uuid, p_n integer, p_app text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  e jsonb := edu.entitlement(p_uid);
  cap integer;
  cur integer;
begin
  if not coalesce((e ->> 'trial')::boolean, false) or coalesce(p_n, 0) <= 0 then
    return;
  end if;
  cap := coalesce((e ->> 'trial_students')::integer, 60);
  perform pg_advisory_xact_lock(hashtext('edu-murid'), hashtext(p_uid::text));
  insert into edu.student_quota (user_id, used)
  values (p_uid, (select count(*) from public.students where user_id = p_uid))
  on conflict (user_id) do nothing;
  select used into cur from edu.student_quota where user_id = p_uid;
  if cur + p_n > cap then
    raise exception 'Kuota PRO Gratis % murid sudah terpakai (% dari %). Murid yang sudah ada tetap bisa dibuka, diubah, dan diekspor di semua aplikasi. Murid yang dihapus tidak mengembalikan kuota. Tambah murid tanpa batas dengan paket berbayar di halaman Akun.', cap, cur, cap using errcode = 'P0001';
  end if;
  update edu.student_quota set used = used + p_n, updated_at = now() where user_id = p_uid;
  insert into edu.student_quota_log (user_id, app, delta) values (p_uid, p_app, p_n);
end;
$$;

create or replace function public.hadir_student_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.students where id = new.id) then
    return new;
  end if;
  perform edu.student_quota_take(new.user_id, 1, 'hadir');
  return new;
end;
$$;

drop trigger if exists hadir_student_limit on public.students;
create trigger hadir_student_limit before insert on public.students for each row execute function public.hadir_student_limit();

create or replace function edu.month_start() returns timestamptz
language sql stable set search_path = '' as $$
  select date_trunc('month', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta'
$$;

create or replace function edu.trial_activity(p_uid uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'classes', (select count(*) from public.classes where user_id = p_uid),
    'attendance_sessions', (select count(*) from public.attendance_sessions where user_id = p_uid and created_at >= edu.month_start()),
    'journals', (select count(*) from public.journals where user_id = p_uid and created_at >= edu.month_start()),
    'finances', (select count(*) from public.finances where user_id = p_uid and created_at >= edu.month_start()))
$$;

create or replace function public.hadir_trial_volume() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  e jsonb;
  cap integer;
  n integer;
  monthly boolean := tg_table_name <> 'classes';
  what text := case tg_table_name when 'classes' then 'kelas' when 'attendance_sessions' then 'sesi presensi per bulan'
                 when 'journals' then 'jurnal per bulan' else 'transaksi kas per bulan' end;
begin
  if tg_table_name = 'classes' and exists (select 1 from public.classes where id = new.id) then
    return new;
  end if;
  e := edu.entitlement(new.user_id);
  if not coalesce((e ->> 'trial')::boolean, false) then
    return new;
  end if;
  select v into cap from edu.meta where k = case when monthly then 'trial_month_' else 'trial_cap_' end || tg_table_name;
  if cap is null then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtext('edu-' || tg_table_name), hashtext(new.user_id::text));
  if monthly then
    execute format('select count(*) from public.%I where user_id = $1 and created_at >= $2', tg_table_name) into n using new.user_id, edu.month_start();
  else
    execute format('select count(*) from public.%I where user_id = $1', tg_table_name) into n using new.user_id;
  end if;
  if n >= cap then
    raise exception 'Batas PRO Gratis % % tercapai. Data lama tetap bisa dibuka, diubah, dan diekspor.% Pilih paket berbayar di halaman Akun untuk menambah lagi.',
      cap, what, case when monthly then ' Batas bulanan diisi ulang awal bulan depan.' else '' end using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists hadir_trial_volume on public.classes;
create trigger hadir_trial_volume before insert on public.classes for each row execute function public.hadir_trial_volume();
drop trigger if exists hadir_trial_volume on public.attendance_sessions;
create trigger hadir_trial_volume before insert on public.attendance_sessions for each row execute function public.hadir_trial_volume();
drop trigger if exists hadir_trial_volume on public.journals;
create trigger hadir_trial_volume before insert on public.journals for each row execute function public.hadir_trial_volume();
drop trigger if exists hadir_trial_volume on public.finances;
create trigger hadir_trial_volume before insert on public.finances for each row execute function public.hadir_trial_volume();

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
  keys text[] := array['trial_on', 'trial_students', 'trial_submissions', 'trial_docs', 'trial_mb',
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
      'converted', (select count(distinct s.user_id) from edu.subscriptions s join edu.student_quota q on q.user_id = s.user_id where s.order_id is not null));
  elsif p_action = 'cfg_set' then
    why := edu.need_reason(a);
    ck := a ->> 'key';
    if not (ck = any (keys)) then
      raise exception 'Pengaturan tidak dikenal.' using errcode = '22023';
    end if;
    val := (a ->> 'value')::integer;
    if val is null or val < 0 or (ck = 'trial_on' and val > 1) or val > 100000 then
      raise exception 'Nilai tidak valid.' using errcode = '22023';
    end if;
    select to_jsonb(m.v) into before from edu.meta m where m.k = ck;
    insert into edu.meta as m (k, v) values (ck, val) on conflict (k) do update set v = excluded.v;
    insert into edu.audit (actor, action, detail) values (actor, 'trial_cfg', jsonb_build_object('key', ck, 'before', before, 'after', val, 'reason', why));
    return jsonb_build_object('ok', true, 'key', ck, 'value', val);
  elsif p_action = 'usage' or p_action = 'restore' then
    uid := (a ->> 'user_id')::uuid;
    if not exists (select 1 from auth.users where id = uid) then
      raise exception 'Akun tidak ditemukan.';
    end if;
    if p_action = 'usage' then
      return jsonb_build_object('students_used', edu.students_used(uid),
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

create or replace function public.edu_me() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  em text := edu.my_email();
  inv record;
  ent jsonb;
begin
  if uid is null then
    raise exception 'Silakan masuk terlebih dahulu.' using errcode = '42501';
  end if;
  if em is not null then
    for inv in select i.school_id from edu.invites i where i.email = em loop
      if not exists (select 1 from edu.seats where school_id = inv.school_id and user_id = uid)
         and (select count(*) from edu.seats where school_id = inv.school_id) < edu.school_capacity(inv.school_id) then
        insert into edu.seats (school_id, user_id) values (inv.school_id, uid) on conflict do nothing;
        delete from edu.invites where school_id = inv.school_id and email = em;
      end if;
    end loop;
  end if;
  perform edu.expire_orders();
  ent := edu.entitlement(uid);
  return jsonb_build_object(
    'email', em,
    'entitlement', ent,
    'hadir_students', (select count(*) from public.students s where s.user_id = uid),
    'trial', case when coalesce((ent ->> 'trial')::boolean, false) then jsonb_build_object(
               'students_used', edu.students_used(uid), 'students_cap', (ent ->> 'trial_students')::integer)
               || edu.trial_activity(uid)
               || jsonb_build_object('caps', jsonb_build_object(
                    'classes', (select v from edu.meta where k = 'trial_cap_classes'),
                    'attendance_sessions', (select v from edu.meta where k = 'trial_month_attendance_sessions'),
                    'journals', (select v from edu.meta where k = 'trial_month_journals'),
                    'finances', (select v from edu.meta where k = 'trial_month_finances'))) end,
    'plans', edu.plans_json(),
    'sadira', jsonb_build_object(
      'status', case
        when exists (select 1 from sadira.profiles p where p.user_id = uid and p.role = 'super_admin') then 'admin'
        when exists (select 1 from sadira.profiles p where p.user_id = uid and p.role = 'teacher' and p.account_status = 'active') then 'active'
        when exists (select 1 from sadira.profiles p where p.user_id = uid and p.account_status = 'suspended') then 'suspended'
        when exists (select 1 from sadira.teacher_registrations r where r.user_id = uid) then 'pending'
        else 'none' end,
      'price', sadira.price_per_use()),
    'orders', coalesce((select jsonb_agg(edu.order_json(o) order by o.created_at desc)
              from (select * from edu.orders where user_id = uid order by created_at desc limit 20) o), '[]'::jsonb),
    'schools', coalesce((select jsonb_agg(jsonb_build_object(
                'school_id', s.id, 'name', s.name, 'capacity', edu.school_capacity(s.id),
                'seats', coalesce((select jsonb_agg(jsonb_build_object('email', lower(u.email), 'owner', u.id = s.owner_id) order by t.added_at)
                          from edu.seats t join auth.users u on u.id = t.user_id where t.school_id = s.id), '[]'::jsonb),
                'invites', coalesce((select jsonb_agg(i.email order by i.created_at) from edu.invites i where i.school_id = s.id), '[]'::jsonb))
                order by s.created_at)
              from edu.schools s where s.owner_id = uid), '[]'::jsonb),
    'memberships', coalesce((select jsonb_agg(s.name order by s.name)
              from edu.seats t join edu.schools s on s.id = t.school_id where t.user_id = uid and s.owner_id <> uid), '[]'::jsonb));
end;
$$;

revoke all on all functions in schema edu from public, anon, authenticated;
revoke all on function public.hadir_student_limit() from public, anon, authenticated;
revoke all on function public.hadir_trial_volume() from public, anon, authenticated;
revoke all on function public.server_edu_trial(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_edu_trial(text, text, jsonb) to service_role;
revoke all on function public.hadir_class_limit() from public, anon, authenticated;
revoke all on function public.edu_me() from public, anon;
grant execute on function public.edu_me() to authenticated;
