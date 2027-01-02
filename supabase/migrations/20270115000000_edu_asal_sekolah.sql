create table if not exists edu.asal_sekolah (
  user_id uuid primary key references auth.users (id) on delete cascade,
  sekolah text not null check (char_length(sekolah) between 5 and 120),
  at timestamptz not null default now(),
  aktif_at timestamptz
);
create index if not exists asal_sekolah_aktif_idx on edu.asal_sekolah (aktif_at) where aktif_at is not null;
alter table edu.asal_sekolah enable row level security;
revoke all on edu.asal_sekolah from public, anon, authenticated;

insert into edu.meta (k, v) values ('trial_school_auto', 1), ('trial_school_day', 50) on conflict (k) do nothing;

create or replace function edu.sekolah_otomatis() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select m.v from edu.meta m where m.k = 'trial_school_auto'), 0) = 1
$$;
revoke all on function edu.sekolah_otomatis() from public, anon, authenticated;

create or replace function edu.sekolah_hari_ini() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from edu.asal_sekolah
  where aktif_at >= date_trunc('day', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta'
$$;
revoke all on function edu.sekolah_hari_ini() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION edu.entitlement(p_uid uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  e jsonb;
  le timestamptz;
  c jsonb;
  rv text;
begin
  if exists (select 1 from edu.accounts where user_id = p_uid and suspended_at is not null) then
    return jsonb_build_object('status', 'none', 'plan', null, 'features', '[]'::jsonb, 'docs_limit', 0, 'storage_mb', 0,
      'submissions_month', 0, 'provisional', false, 'items', '[]'::jsonb, 'suspended', true,
      'blocked', exists (select 1 from edu.accounts where user_id = p_uid and blocked_at is not null));
  end if;
  e := edu.ent_base(p_uid);
  if e ->> 'status' = 'active' then
    return e || jsonb_build_object('students_cap', edu.paid_students_cap(e));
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
    select r.status into rv from edu.trial_reviews r where r.user_id = p_uid;
    if coalesce((c ->> 'trial_approval')::integer, 0) = 1 and rv is distinct from 'approved' then
      if rv = 'rejected' then
        return e || jsonb_build_object('trial_rejected', true);
      end if;
      return e || jsonb_build_object('trial_pending', true,
        'minta_sekolah', not exists (select 1 from edu.asal_sekolah a where a.user_id = p_uid));
    end if;
    if rv = 'rejected' then
      return e || jsonb_build_object('trial_rejected', true);
    end if;
    return jsonb_build_object('status', 'active', 'plan', 'trial', 'plan_name', 'PRO Gratis',
      'features', to_jsonb(edu.expand(array['studio', 'hadir'])),
      'docs_limit', coalesce((c ->> 'trial_docs')::integer, 2),
      'storage_mb', coalesce((c ->> 'trial_mb')::integer, 20),
      'submissions_month', coalesce((c ->> 'trial_submissions')::integer, 60),
      'provisional', false, 'items', '[]'::jsonb, 'trial', true,
      'trial_students', coalesce((c ->> 'trial_students')::integer, 30));
  end if;
  return e;
end;
$function$;
revoke all on function edu.entitlement(uuid) from public, anon, authenticated;

create or replace function edu.user_row(p_uid uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'user_id', u.id, 'email', lower(u.email),
    'name', left(coalesce(nullif(u.raw_user_meta_data ->> 'full_name', ''), nullif(u.raw_user_meta_data ->> 'name', ''), ''), 80),
    'provider', coalesce(u.raw_app_meta_data ->> 'provider', 'email'),
    'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at,
    'state', edu.user_state(u.id),
    'verified', u.email_confirmed_at is not null,
    'sekolah', (select k.sekolah from edu.asal_sekolah k where k.user_id = u.id),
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
revoke all on function edu.user_row(uuid) from public, anon, authenticated;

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
                       'trial_cap_classes', 'trial_month_attendance_sessions', 'trial_month_journals', 'trial_month_finances',
                       'trial_school_auto', 'trial_school_day'];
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
      'tanpa_sekolah', (select count(*) from auth.users x where x.email_confirmed_at is not null and edu.user_state(x.id) = 'pending'
                          and not exists (select 1 from edu.asal_sekolah k where k.user_id = x.id)),
      'sekolah_hari_ini', edu.sekolah_hari_ini(),
      'pending', (select count(*) from auth.users x
                    where x.email_confirmed_at is not null
                      and (not edu.sekolah_otomatis() or exists (select 1 from edu.asal_sekolah k where k.user_id = x.id))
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
    if val is null or val < 0 or (ck in ('trial_on', 'trial_approval', 'trial_school_auto') and val > 1) or val > 100000 then
      raise exception 'Nilai tidak valid.' using errcode = '22023';
    end if;
    select to_jsonb(m.v) into before from edu.meta m where m.k = ck;
    insert into edu.meta as m (k, v) values (ck, val) on conflict (k) do update set v = excluded.v;
    insert into edu.audit (actor, action, detail) values (actor, 'trial_cfg', jsonb_build_object('key', ck, 'before', before, 'after', val, 'reason', why));
    return jsonb_build_object('ok', true, 'key', ck, 'value', val);
  elsif p_action = 'pending' then
    return jsonb_build_object('users', coalesce((select jsonb_agg(jsonb_build_object('user_id', u.id, 'email', lower(u.email),
        'name', left(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', ''), 80),
        'sekolah', (select k.sekolah from edu.asal_sekolah k where k.user_id = u.id),
        'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at) order by u.created_at desc)
      from (select * from auth.users x
            where x.email_confirmed_at is not null
              and (not edu.sekolah_otomatis() or exists (select 1 from edu.asal_sekolah k where k.user_id = x.id))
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

create or replace function public.edu_isi_sekolah(p_sekolah text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  nm text := btrim(regexp_replace(coalesce(p_sekolah, ''), '[[:space:][:cntrl:]]+', ' ', 'g'));
begin
  if uid is null then
    raise exception 'Silakan masuk terlebih dahulu.' using errcode = '42501';
  end if;
  if not exists (select 1 from auth.users u where u.id = uid and u.email_confirmed_at is not null) then
    raise exception 'Verifikasi email Anda dulu.' using errcode = '42501';
  end if;
  if char_length(nm) not between 5 and 120 or char_length(regexp_replace(nm, '[^[:alpha:]]', '', 'g')) < 4
     or nm ~ '[<>@]' or nm ~ '://' or nm ~ '(.)\1{3,}' then
    raise exception 'Tulis nama sekolah lengkap, misalnya SMP Negeri 1 Contoh.' using errcode = '22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('edu.asal_sekolah'));
  if not coalesce((edu.entitlement(uid) ->> 'trial_pending')::boolean, false) then
    return edu.entitlement(uid);
  end if;
  insert into edu.asal_sekolah as k (user_id, sekolah) values (uid, nm)
  on conflict (user_id) do update set sekolah = excluded.sekolah, at = now();
  if edu.sekolah_otomatis()
     and edu.sekolah_hari_ini() < coalesce((select m.v from edu.meta m where m.k = 'trial_school_day'), 0) then
    insert into edu.trial_reviews (user_id, status, actor, reason, at)
    values (uid, 'approved', 'otomatis', 'Nama sekolah diisi guru', now())
    on conflict (user_id) do nothing;
    if found then
      update edu.asal_sekolah set aktif_at = now() where user_id = uid;
      insert into edu.audit (actor, action, user_id, detail)
      values ('otomatis', 'trial_approve', uid, jsonb_build_object('reason', 'Nama sekolah diisi guru'));
    end if;
  end if;
  return edu.entitlement(uid);
end;
$$;
revoke all on function public.edu_isi_sekolah(text) from public, anon;
grant execute on function public.edu_isi_sekolah(text) to authenticated;
