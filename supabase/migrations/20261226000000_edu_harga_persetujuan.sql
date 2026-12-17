alter table edu.plans add column if not exists year_price integer;
alter table edu.plans add column if not exists students_cap integer;
alter table edu.plans drop constraint if exists plans_year_price_1000;
alter table edu.plans add constraint plans_year_price_1000 check (year_price is null or (year_price >= 1000 and year_price % 1000 = 0));
alter table edu.plans drop constraint if exists plans_students_cap;
alter table edu.plans add constraint plans_students_cap check (students_cap is null or students_cap between 1 and 100000);

insert into edu.plans (code, name, seats, monthly_price, year_price, features, docs_limit, storage_mb, submissions_month, students_cap, sort, kind) values
  ('guru', 'PRO Guru', 1, 29000, 249000, array['studio', 'hadir'], 20, 1024, 1200, 200, 1, 'bundle'),
  ('school20', 'PRO Sekolah 20', 20, 249000, null, array['studio', 'hadir'], 20, 1024, 1200, 200, 3, 'bundle')
on conflict (code) do nothing;

insert into edu.price_log (actor, plan_code, before, after)
select 'migrasi', p.code, jsonb_build_object('active', true), jsonb_build_object('active', false)
from edu.plans p where p.code in ('studio', 'complete', 'school10', 'school30') and p.active;
update edu.plans set active = false where code in ('studio', 'complete', 'school10', 'school30') and active;

insert into edu.meta (k, v) values ('trial_approval', 1) on conflict (k) do nothing;
update edu.meta m set v = x.v from (values ('trial_students', 60, 30), ('trial_submissions', 120, 60), ('trial_cap_classes', 2, 1),
  ('trial_month_attendance_sessions', 40, 20), ('trial_month_journals', 20, 10), ('trial_month_finances', 50, 30)) as x(k, old, v)
where m.k = x.k and m.v = x.old;

create table if not exists edu.trial_reviews (
  user_id uuid primary key references auth.users (id) on delete cascade,
  status text not null check (status in ('approved', 'rejected')),
  actor text not null check (char_length(actor) <= 200),
  reason text check (char_length(reason) <= 300),
  at timestamptz not null default now()
);
alter table edu.trial_reviews enable row level security;
revoke all on edu.trial_reviews from public, anon, authenticated;

insert into edu.trial_reviews (user_id, status, actor, reason)
select distinct u.id, 'approved', 'migrasi', 'Sudah memakai PRO Gratis sebelum persetujuan admin berlaku'
from auth.users u
where (exists (select 1 from edu.student_quota q where q.user_id = u.id) or exists (select 1 from public.classes c where c.user_id = u.id))
  and not exists (select 1 from edu.subscriptions s where s.user_id = u.id)
on conflict (user_id) do nothing;

create or replace function edu.paid_students_cap(p_ent jsonb) returns integer
language sql stable security definer set search_path = '' as $$
  select case when count(*) = 0 or bool_or(p.students_cap is null) then null else max(p.students_cap) end
  from jsonb_array_elements(coalesce(p_ent -> 'items', '[]'::jsonb)) i
  join edu.plans p on p.code = i ->> 'plan'
  where 'hadir' = any (edu.expand(p.features))
$$;

create or replace function edu.entitlement(p_uid uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  e jsonb;
  le timestamptz;
  c jsonb;
  rv text;
begin
  if exists (select 1 from edu.accounts where user_id = p_uid and suspended_at is not null) then
    return jsonb_build_object('status', 'none', 'plan', null, 'features', '[]'::jsonb, 'docs_limit', 0, 'storage_mb', 0,
      'submissions_month', 0, 'provisional', false, 'items', '[]'::jsonb, 'suspended', true);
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
      return e || jsonb_build_object(case when rv = 'rejected' then 'trial_rejected' else 'trial_pending' end, true);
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
$$;

create or replace function public.hadir_student_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  e jsonb;
  cap integer;
begin
  if exists (select 1 from public.students where id = new.id) then
    return new;
  end if;
  e := edu.entitlement(new.user_id);
  if e ? 'trial_pending' then
    raise exception 'PRO Gratis Anda menunggu persetujuan admin. Data baru bisa ditambahkan setelah disetujui atau setelah memilih paket berbayar.' using errcode = 'P0001';
  end if;
  if coalesce((e ->> 'trial')::boolean, false) then
    perform edu.student_quota_take(new.user_id, 1, 'hadir');
    return new;
  end if;
  cap := (e ->> 'students_cap')::integer;
  if e ->> 'status' = 'active' and cap is not null then
    perform pg_advisory_xact_lock(hashtext('edu-murid'), hashtext(new.user_id::text));
    if (select count(*) from public.students where user_id = new.user_id) >= cap then
      raise exception 'Paket Anda mencakup maksimal % murid terdaftar. Hapus murid yang sudah tidak aktif, atau pilih paket sekolah di halaman Akun.', cap using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.hadir_trial_pending() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'classes' and exists (select 1 from public.classes where id = new.id) then
    return new;
  end if;
  if edu.entitlement(new.user_id) ? 'trial_pending' then
    raise exception 'PRO Gratis Anda menunggu persetujuan admin. Data baru bisa ditambahkan setelah disetujui atau setelah memilih paket berbayar.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists hadir_trial_pending on public.classes;
create trigger hadir_trial_pending before insert on public.classes for each row execute function public.hadir_trial_pending();
drop trigger if exists hadir_trial_pending on public.attendance_sessions;
create trigger hadir_trial_pending before insert on public.attendance_sessions for each row execute function public.hadir_trial_pending();
drop trigger if exists hadir_trial_pending on public.journals;
create trigger hadir_trial_pending before insert on public.journals for each row execute function public.hadir_trial_pending();
drop trigger if exists hadir_trial_pending on public.finances;
create trigger hadir_trial_pending before insert on public.finances for each row execute function public.hadir_trial_pending();

create or replace function edu.plans_json() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'kind', kind, 'seats', seats, 'monthly_price', monthly_price,
    'quarter_price', monthly_price * 3, 'semester_price', monthly_price * 6, 'year_price', coalesce(year_price, monthly_price * 10), 'features', to_jsonb(edu.expand(features)),
    'docs_limit', docs_limit, 'storage_mb', storage_mb, 'submissions_month', submissions_month) order by sort), '[]'::jsonb)
  from edu.plans where active;
$$;

create or replace function public.edu_checkout(p_items jsonb, p_idempotency_key text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  o edu.orders;
  pl edu.plans;
  it jsonb;
  per text;
  sid uuid;
  base integer := 0;
  codes text[] := '{}';
  feats text[] := '{}';
  rows jsonb := '[]'::jsonb;
  schools integer := 0;
  tries integer := 0;
begin
  if uid is null then
    raise exception 'Silakan masuk terlebih dahulu.' using errcode = '42501';
  end if;
  if coalesce(p_idempotency_key, '') !~ '^[A-Za-z0-9-]{16,64}$' then
    raise exception 'Kunci permintaan tidak valid. Muat ulang halaman.';
  end if;
  select * into o from edu.orders where user_id = uid and idempotency_key = p_idempotency_key;
  if found then
    return edu.order_json(o) || jsonb_build_object('replayed', true);
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 10 then
    raise exception 'Keranjang harus berisi 1–10 paket.';
  end if;
  if not sadira.hit_limit('edu-order', uid::text, 10, 3600) then
    raise exception 'Terlalu banyak permintaan tagihan. Coba lagi nanti.';
  end if;
  perform edu.expire_orders();
  if (select count(*) from edu.orders where user_id = uid and status in ('pending', 'submitted')) >= 3 then
    raise exception 'Masih ada 3 tagihan yang belum selesai. Selesaikan atau batalkan dulu.';
  end if;

  for it in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(it) <> 'object' then
      raise exception 'Isi keranjang tidak valid.';
    end if;
    select * into pl from edu.plans where code = it ->> 'plan' and active;
    if not found then
      raise exception 'Paket tidak ditemukan. Muat ulang halaman.';
    end if;
    if pl.code = any (codes) then
      raise exception 'Paket % ada dua kali di keranjang.', pl.name;
    end if;
    per := it ->> 'period';
    if per is null or per not in ('quarter', 'semester', 'year') then
      raise exception 'Pilih periode 3, 6, atau 12 bulan untuk %.', pl.name;
    end if;
    sid := null;
    if pl.seats > 1 then
      schools := schools + 1;
      if schools > 1 then
        raise exception 'Satu checkout hanya untuk satu paket sekolah.';
      end if;
      if nullif(it ->> 'school_id', '') is not null then
        sid := (it ->> 'school_id')::uuid;
        if not exists (select 1 from edu.schools where id = sid and owner_id = uid) then
          raise exception 'Sekolah tidak ditemukan atau bukan milik Anda.' using errcode = '42501';
        end if;
      else
        if char_length(btrim(coalesce(it ->> 'school_name', ''))) < 3 then
          raise exception 'Isi nama sekolah untuk % (minimal 3 karakter).', pl.name;
        end if;
        if (select count(*) from edu.schools where owner_id = uid) >= 5 then
          raise exception 'Batas 5 sekolah per akun tercapai.';
        end if;
        insert into edu.schools (owner_id, name) values (uid, left(btrim(it ->> 'school_name'), 120)) returning id into sid;
        insert into edu.seats (school_id, user_id) values (sid, uid);
      end if;
    end if;
    codes := codes || pl.code;
    if pl.kind = 'bundle' then feats := feats || edu.expand(pl.features); end if;
    rows := rows || jsonb_build_object('plan', pl.code, 'kind', pl.kind, 'features', to_jsonb(pl.features), 'period', per,
      'months', case per when 'quarter' then 3 when 'semester' then 6 else 12 end,
      'amount', case per when 'quarter' then pl.monthly_price * 3 when 'semester' then pl.monthly_price * 6 else coalesce(pl.year_price, pl.monthly_price * 10) end, 'school_id', sid);
    base := base + case per when 'quarter' then pl.monthly_price * 3 when 'semester' then pl.monthly_price * 6 else coalesce(pl.year_price, pl.monthly_price * 10) end;
  end loop;

  for it in select value from jsonb_array_elements(rows) loop
    if it ->> 'kind' = 'app' and (select bool_and(f = any (feats)) from jsonb_array_elements_text(it -> 'features') f) then
      raise exception 'Aplikasi % sudah termasuk dalam paket lengkap di keranjang. Hapus salah satunya.', (select name from edu.plans where code = it ->> 'plan');
    end if;
  end loop;

  loop
    tries := tries + 1;
    begin
      insert into edu.orders (reference, user_id, school_id, idempotency_key, base_amount, unique_code, total_amount, expires_at)
      select 'EDU-' || sadira.random_code(6), uid, null, p_idempotency_key, base, c.code, base + c.code, now() + interval '72 hours'
      from (select 500 + floor(random() * 500)::integer as code) c
      returning * into o;
      exit;
    exception when unique_violation then
      select * into o from edu.orders where user_id = uid and idempotency_key = p_idempotency_key;
      if found then
        return edu.order_json(o) || jsonb_build_object('replayed', true);
      end if;
      if tries >= 25 then
        raise exception 'Kode unik pembayaran sedang penuh. Coba lagi beberapa menit lagi.';
      end if;
    end;
  end loop;
  insert into edu.order_items (order_id, plan_code, period, months, amount, school_id)
  select o.id, r ->> 'plan', r ->> 'period', (r ->> 'months')::integer, (r ->> 'amount')::integer, nullif(r ->> 'school_id', '')::uuid
  from jsonb_array_elements(rows) r;
  return edu.order_json(o) || jsonb_build_object('replayed', false);
end;
$$;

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
      'pending', (select count(*) from auth.users x
                    where not exists (select 1 from edu.trial_reviews r where r.user_id = x.id)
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
            where not exists (select 1 from edu.trial_reviews r where r.user_id = x.id)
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

revoke all on all functions in schema edu from public, anon, authenticated;
revoke all on function public.hadir_student_limit() from public, anon, authenticated;
revoke all on function public.hadir_trial_pending() from public, anon, authenticated;
revoke all on function public.server_edu_trial(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_edu_trial(text, text, jsonb) to service_role;
revoke all on function public.edu_checkout(jsonb, text) from public, anon;
grant execute on function public.edu_checkout(jsonb, text) to authenticated;
