create extension if not exists pgcrypto with schema extensions;

create schema if not exists sadira;
revoke all on schema sadira from public;

create table sadira.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  school_code text not null unique check (school_code ~ '^[A-Z0-9-]{3,20}$'),
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now()
);

create table sadira.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  role text not null default 'teacher' check (role in ('super_admin', 'teacher')),
  account_status text not null default 'pending' check (account_status in ('pending', 'active', 'rejected', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table sadira.teacher_registrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references sadira.profiles (user_id) on delete cascade,
  requested_school_info jsonb not null default '{}'::jsonb,
  verification_status text not null default 'pending' check (verification_status in ('pending', 'approved', 'rejected')),
  review_note text check (review_note is null or char_length(review_note) <= 300),
  reviewed_by uuid references sadira.profiles (user_id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table sadira.classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references sadira.schools (id) on delete cascade,
  class_name text not null check (char_length(class_name) between 1 and 60),
  academic_year text not null check (academic_year ~ '^[0-9]{4}/[0-9]{4}$'),
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now(),
  unique (school_id, class_name, academic_year),
  unique (id, school_id)
);

create table sadira.teacher_assignments (
  teacher_user_id uuid not null references sadira.profiles (user_id) on delete cascade,
  school_id uuid not null,
  class_id uuid not null,
  assigned_by uuid references sadira.profiles (user_id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (teacher_user_id, class_id),
  foreign key (class_id, school_id) references sadira.classes (id, school_id) on delete cascade
);
create index teacher_assignments_class_idx on sadira.teacher_assignments (class_id);

create table sadira.queue_sessions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  class_id uuid not null,
  session_date date not null,
  status text not null default 'open' check (status in ('draft', 'open', 'paused', 'closed', 'expired')),
  event_code_hash text not null,
  expires_at timestamptz not null,
  last_queue_number integer not null default 0 check (last_queue_number >= 0),
  max_tickets integer not null default 300 check (max_tickets between 1 and 2000),
  created_by uuid references sadira.profiles (user_id) on delete set null,
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  foreign key (class_id, school_id) references sadira.classes (id, school_id) on delete cascade
);
create index queue_sessions_class_idx on sadira.queue_sessions (class_id, session_date desc);

create table sadira.queue_session_codes (
  session_id uuid primary key references sadira.queue_sessions (id) on delete cascade,
  event_code text not null
);

create table sadira.queue_tickets (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sadira.queue_sessions (id) on delete cascade,
  queue_number integer not null check (queue_number > 0),
  ticket_token_hash text not null unique,
  device_key_hash text,
  minimal_parent_fields jsonb not null default '{}'::jsonb,
  status text not null default 'waiting' check (status in ('waiting', 'called', 'serving', 'completed', 'skipped', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, queue_number)
);
create index queue_tickets_session_status_idx on sadira.queue_tickets (session_id, status, queue_number);
create index queue_tickets_device_idx on sadira.queue_tickets (session_id, device_key_hash) where device_key_hash is not null;

create table sadira.queue_events (
  id bigint generated always as identity primary key,
  ticket_id uuid references sadira.queue_tickets (id) on delete cascade,
  session_id uuid not null references sadira.queue_sessions (id) on delete cascade,
  event_type text not null check (char_length(event_type) <= 40),
  actor_user_id uuid,
  created_at timestamptz not null default now()
);
create index queue_events_session_idx on sadira.queue_events (session_id, created_at);

create table sadira.admin_audit_logs (
  id bigint generated always as identity primary key,
  admin_user_id uuid not null,
  action text not null,
  target_type text not null,
  target_id text,
  metadata_minimal jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table sadira.rate_limits (
  bucket text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 0
);

alter table sadira.schools enable row level security;
alter table sadira.profiles enable row level security;
alter table sadira.teacher_registrations enable row level security;
alter table sadira.classes enable row level security;
alter table sadira.teacher_assignments enable row level security;
alter table sadira.queue_sessions enable row level security;
alter table sadira.queue_session_codes enable row level security;
alter table sadira.queue_tickets enable row level security;
alter table sadira.queue_events enable row level security;
alter table sadira.admin_audit_logs enable row level security;
alter table sadira.rate_limits enable row level security;

create or replace function sadira.today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Jakarta')::date
$$;

create or replace function sadira.sha(p text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(convert_to(coalesce(p, ''), 'UTF8'), 'sha256'), 'hex')
$$;

create or replace function sadira.random_code(p_len integer) returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea := extensions.gen_random_bytes(p_len * 2);
  out text := '';
  i integer;
  v integer;
begin
  i := 0;
  while char_length(out) < p_len loop
    if i >= length(bytes) then
      bytes := extensions.gen_random_bytes(p_len * 2);
      i := 0;
    end if;
    v := get_byte(bytes, i);
    i := i + 1;
    if v < 248 then
      out := out || substr(alphabet, (v % 31) + 1, 1);
    end if;
  end loop;
  return out;
end;
$$;

create or replace function sadira.clean_text(p text, p_max integer) returns text
language sql immutable set search_path = '' as $$
  select left(btrim(regexp_replace(regexp_replace(coalesce(p, ''), '[[:cntrl:]<>]', '', 'g'), '\s+', ' ', 'g')), p_max)
$$;

create or replace function sadira.current_profile() returns sadira.profiles
language sql stable security definer set search_path = '' as $$
  select p.* from sadira.profiles p where p.user_id = auth.uid()
$$;

create or replace function sadira.is_active_teacher() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from sadira.profiles p
    where p.user_id = auth.uid() and p.role = 'teacher' and p.account_status = 'active'
  )
$$;

create or replace function sadira.is_super_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from sadira.profiles p
    where p.user_id = auth.uid() and p.role = 'super_admin' and p.account_status = 'active'
  )
$$;

create or replace function sadira.can_manage_class(p_class_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select sadira.is_active_teacher() and exists (
    select 1
    from sadira.teacher_assignments a
    join sadira.classes c on c.id = a.class_id and c.school_id = a.school_id
    join sadira.schools s on s.id = c.school_id
    where a.teacher_user_id = auth.uid() and a.class_id = p_class_id
      and c.status = 'active' and s.status = 'active'
  )
$$;

create or replace function sadira.can_manage_session(p_session_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from sadira.queue_sessions qs
    where qs.id = p_session_id and sadira.can_manage_class(qs.class_id)
  )
$$;

create or replace function sadira.require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not sadira.is_super_admin() then
    raise exception 'Akses admin ditolak.' using errcode = '42501';
  end if;
  if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then
    raise exception 'Verifikasi MFA diperlukan untuk Admin Pusat.' using errcode = '42501';
  end if;
end;
$$;

create or replace function sadira.require_teacher_session(p_session_id uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not sadira.can_manage_session(p_session_id) then
    raise exception 'Sesi tidak ditemukan atau bukan kelas yang ditugaskan.' using errcode = '42501';
  end if;
end;
$$;

create or replace function sadira.client_fingerprint() returns text
language plpgsql stable set search_path = '' as $$
declare
  h json;
  ip text;
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::json;
  exception when others then
    h := null;
  end;
  ip := coalesce(h ->> 'cf-connecting-ip', h ->> 'x-real-ip', split_part(coalesce(h ->> 'x-forwarded-for', ''), ',', 1));
  ip := nullif(btrim(coalesce(ip, '')), '');
  return sadira.sha('ip:' || coalesce(ip, 'unknown'));
end;
$$;

create or replace function sadira.bucket_key(p_action text, p_scope text) returns text
language sql stable set search_path = '' as $$
  select p_action || ':' || sadira.sha(coalesce(p_scope, '') || '|' || sadira.client_fingerprint())
$$;

create or replace function sadira.over_limit(p_action text, p_scope text, p_max integer, p_window_seconds integer) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select r.hits >= p_max from sadira.rate_limits r
    where r.bucket = sadira.bucket_key(p_action, p_scope)
      and r.window_start >= now() - make_interval(secs => p_window_seconds)), false)
$$;

create or replace function sadira.hit_limit(p_action text, p_scope text, p_max integer, p_window_seconds integer) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  k text := sadira.bucket_key(p_action, p_scope);
  n integer;
begin
  insert into sadira.rate_limits as r (bucket, window_start, hits)
  values (k, now(), 1)
  on conflict (bucket) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into n;
  if random() < 0.01 then
    delete from sadira.rate_limits where window_start < now() - interval '1 day';
  end if;
  return n <= p_max;
end;
$$;

create or replace function sadira.expire_if_needed(p_session_id uuid) returns void
language sql volatile security definer set search_path = '' as $$
  update sadira.queue_sessions
  set status = 'expired', closed_at = coalesce(closed_at, now())
  where id = p_session_id and status in ('draft', 'open', 'paused') and expires_at <= now()
$$;

create or replace function sadira.audit(p_action text, p_target_type text, p_target_id text, p_meta jsonb) returns void
language sql volatile security definer set search_path = '' as $$
  insert into sadira.admin_audit_logs (admin_user_id, action, target_type, target_id, metadata_minimal)
  values (auth.uid(), p_action, p_target_type, p_target_id, coalesce(p_meta, '{}'::jsonb))
$$;

create or replace function sadira.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into sadira.profiles (user_id, display_name, role, account_status)
  values (new.id, sadira.clean_text(new.raw_user_meta_data ->> 'display_name', 80), 'teacher', 'pending')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists sadira_on_auth_user_created on auth.users;
create trigger sadira_on_auth_user_created
  after insert on auth.users
  for each row execute function sadira.handle_new_user();

create policy profiles_self_or_admin on sadira.profiles for select to authenticated
  using (user_id = auth.uid() or sadira.is_super_admin());
create policy registrations_self_or_admin on sadira.teacher_registrations for select to authenticated
  using (user_id = auth.uid() or sadira.is_super_admin());
create policy schools_assigned_or_admin on sadira.schools for select to authenticated
  using (sadira.is_super_admin() or exists (
    select 1 from sadira.teacher_assignments a where a.school_id = schools.id and a.teacher_user_id = auth.uid() and sadira.is_active_teacher()));
create policy classes_assigned_or_admin on sadira.classes for select to authenticated
  using (sadira.is_super_admin() or sadira.can_manage_class(id));
create policy assignments_self_or_admin on sadira.teacher_assignments for select to authenticated
  using (sadira.is_super_admin() or (teacher_user_id = auth.uid() and sadira.is_active_teacher()));
create policy sessions_assigned_or_admin on sadira.queue_sessions for select to authenticated
  using (sadira.is_super_admin() or sadira.can_manage_class(class_id));
create policy session_codes_assigned on sadira.queue_session_codes for select to authenticated
  using (sadira.can_manage_session(session_id));
create policy tickets_assigned_or_admin on sadira.queue_tickets for select to authenticated
  using (sadira.is_super_admin() or sadira.can_manage_session(session_id));
create policy events_assigned_or_admin on sadira.queue_events for select to authenticated
  using (sadira.is_super_admin() or sadira.can_manage_session(session_id));
create policy audit_admin_only on sadira.admin_audit_logs for select to authenticated
  using (sadira.is_super_admin());

create or replace function public.public_session_info(p_session_id uuid, p_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  s record;
  waiting integer;
begin
  if sadira.over_limit('bad-code', p_session_id::text, 20, 600) or not sadira.hit_limit('session-info', p_session_id::text, 300, 600) then
    return jsonb_build_object('ok', false, 'error', 'Terlalu banyak percobaan. Tunggu beberapa menit lalu pindai ulang QR.');
  end if;
  perform sadira.expire_if_needed(p_session_id);
  select qs.id, qs.status, qs.session_date, qs.expires_at, qs.event_code_hash, c.class_name, c.academic_year, sc.name as school_name
  into s
  from sadira.queue_sessions qs
  join sadira.classes c on c.id = qs.class_id
  join sadira.schools sc on sc.id = qs.school_id
  where qs.id = p_session_id;
  if not found or s.event_code_hash <> sadira.sha(upper(sadira.clean_text(p_code, 40))) then
    perform sadira.hit_limit('bad-code', p_session_id::text, 20, 600);
    return jsonb_build_object('ok', false, 'error', 'QR atau kode sesi tidak valid. Pindai ulang QR yang dipasang sekolah.');
  end if;
  select count(*) into waiting from sadira.queue_tickets t where t.session_id = s.id and t.status = 'waiting';
  return jsonb_build_object('ok', true, 'session', jsonb_build_object(
    'school_name', s.school_name, 'class_name', s.class_name, 'academic_year', s.academic_year,
    'session_date', s.session_date, 'status', s.status, 'expires_at', s.expires_at, 'waiting', waiting,
    'registration_open', s.status = 'open'));
end;
$$;

create or replace function public.public_ticket_create(p_session_id uuid, p_code text, p_parent_label text, p_consent boolean, p_device_key text)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  s sadira.queue_sessions;
  label text := sadira.clean_text(p_parent_label, 40);
  device text := btrim(coalesce(p_device_key, ''));
  device_hash text;
  token text;
  n integer;
  t_id uuid;
begin
  if sadira.over_limit('bad-code', p_session_id::text, 20, 600) or not sadira.hit_limit('ticket-create', '', 60, 60) then
    return jsonb_build_object('ok', false, 'error', 'Terlalu banyak permintaan dari jaringan ini. Coba lagi sebentar lagi.');
  end if;
  if coalesce(p_consent, false) is not true then
    return jsonb_build_object('ok', false, 'error', 'Setujui pemberitahuan privasi sebelum mengambil tiket.');
  end if;
  if device <> '' and device !~ '^[A-Za-z0-9_-]{16,100}$' then
    return jsonb_build_object('ok', false, 'error', 'Permintaan tidak valid. Muat ulang halaman lalu coba lagi.');
  end if;
  device_hash := case when device = '' then null else sadira.sha('device:' || device) end;
  perform sadira.expire_if_needed(p_session_id);
  select * into s from sadira.queue_sessions where id = p_session_id for update;
  if not found or s.event_code_hash <> sadira.sha(upper(sadira.clean_text(p_code, 40))) then
    perform sadira.hit_limit('bad-code', p_session_id::text, 20, 600);
    return jsonb_build_object('ok', false, 'error', 'QR atau kode sesi tidak valid. Pindai ulang QR yang dipasang sekolah.');
  end if;
  if s.status <> 'open' or s.expires_at <= now() then
    return jsonb_build_object('ok', false, 'error', 'Pendaftaran untuk sesi ini sedang tidak dibuka.');
  end if;
  if s.last_queue_number >= s.max_tickets then
    return jsonb_build_object('ok', false, 'error', 'Kuota tiket sesi ini sudah penuh. Hubungi petugas sekolah.');
  end if;
  if device_hash is not null and exists (
    select 1 from sadira.queue_tickets t
    where t.session_id = s.id and t.device_key_hash = device_hash and t.status in ('waiting', 'called', 'serving')
  ) then
    return jsonb_build_object('ok', false, 'error', 'Perangkat ini sudah memiliki tiket aktif pada sesi ini. Buka tiket yang tersimpan.', 'duplicate', true);
  end if;
  update sadira.queue_sessions set last_queue_number = last_queue_number + 1
  where id = s.id returning last_queue_number into n;
  token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into sadira.queue_tickets (session_id, queue_number, ticket_token_hash, device_key_hash, minimal_parent_fields)
  values (s.id, n, sadira.sha(token), device_hash,
          case when label = '' then '{}'::jsonb else jsonb_build_object('label', label) end)
  returning id into t_id;
  insert into sadira.queue_events (ticket_id, session_id, event_type, actor_user_id) values (t_id, s.id, 'created', null);
  return jsonb_build_object('ok', true, 'token', token, 'queue_number', n);
end;
$$;

create or replace function public.public_ticket_status(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  t record;
  ahead integer;
  current_no integer;
begin
  if sadira.over_limit('bad-token', '', 30, 600) or not sadira.hit_limit('ticket-status', '', 120, 60) then
    return jsonb_build_object('ok', false, 'error', 'Terlalu sering memeriksa status. Tunggu sebentar.');
  end if;
  if coalesce(p_token, '') !~ '^[0-9a-f]{64}$' then
    perform sadira.hit_limit('bad-token', '', 30, 600);
    return jsonb_build_object('ok', false, 'error', 'Tiket tidak ditemukan atau sudah tidak berlaku.');
  end if;
  select tk.id, tk.session_id, tk.queue_number, tk.status, tk.updated_at
  into t from sadira.queue_tickets tk where tk.ticket_token_hash = sadira.sha(p_token);
  if not found then
    perform sadira.hit_limit('bad-token', '', 30, 600);
    return jsonb_build_object('ok', false, 'error', 'Tiket tidak ditemukan atau sudah tidak berlaku.');
  end if;
  perform sadira.expire_if_needed(t.session_id);
  select count(*) into ahead from sadira.queue_tickets x
  where x.session_id = t.session_id and x.status = 'waiting' and x.queue_number < t.queue_number;
  select max(x.queue_number) into current_no from sadira.queue_tickets x
  where x.session_id = t.session_id and x.status in ('called', 'serving');
  return (
    select jsonb_build_object('ok', true, 'ticket', jsonb_build_object(
      'queue_number', t.queue_number, 'status', t.status, 'updated_at', t.updated_at,
      'position', case when t.status = 'waiting' then ahead + 1 else 0 end,
      'current_number', current_no,
      'session_status', qs.status, 'session_date', qs.session_date,
      'class_name', c.class_name, 'school_name', sc.name))
    from sadira.queue_sessions qs
    join sadira.classes c on c.id = qs.class_id
    join sadira.schools sc on sc.id = qs.school_id
    where qs.id = t.session_id
  );
end;
$$;

create or replace function public.my_profile() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  p sadira.profiles;
  r sadira.teacher_registrations;
begin
  if auth.uid() is null then
    raise exception 'Silakan login terlebih dahulu.' using errcode = '42501';
  end if;
  p := sadira.current_profile();
  select * into r from sadira.teacher_registrations where user_id = auth.uid();
  return jsonb_build_object(
    'display_name', coalesce(p.display_name, ''),
    'role', coalesce(p.role, 'teacher'),
    'account_status', coalesce(p.account_status, 'pending'),
    'registration_status', r.verification_status,
    'registered', r.id is not null,
    'aal', coalesce(auth.jwt() ->> 'aal', 'aal1'));
end;
$$;

create or replace function public.register_teacher(p_display_name text, p_school_name text, p_school_code text, p_contact text, p_note text)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  p sadira.profiles;
  existing sadira.teacher_registrations;
  info jsonb;
  dname text := sadira.clean_text(p_display_name, 80);
  sname text := sadira.clean_text(p_school_name, 120);
begin
  if auth.uid() is null then
    raise exception 'Silakan login terlebih dahulu.' using errcode = '42501';
  end if;
  if not sadira.hit_limit('register-teacher', auth.uid()::text, 10, 3600) then
    raise exception 'Terlalu banyak pengajuan. Coba lagi nanti.';
  end if;
  if char_length(dname) < 3 or char_length(sname) < 3 then
    raise exception 'Nama guru dan nama sekolah wajib diisi.';
  end if;
  p := sadira.current_profile();
  if p.user_id is null then
    insert into sadira.profiles (user_id, display_name) values (auth.uid(), dname) returning * into p;
  end if;
  if p.role <> 'teacher' then
    raise exception 'Akun ini tidak memerlukan pendaftaran guru.';
  end if;
  if p.account_status in ('active', 'suspended') then
    raise exception 'Status akun tidak dapat diubah melalui pendaftaran.';
  end if;
  info := jsonb_build_object(
    'school_name', sname,
    'school_code', upper(sadira.clean_text(p_school_code, 20)),
    'contact', sadira.clean_text(p_contact, 40),
    'note', sadira.clean_text(p_note, 300));
  select * into existing from sadira.teacher_registrations where user_id = auth.uid();
  if existing.id is null then
    insert into sadira.teacher_registrations (user_id, requested_school_info) values (auth.uid(), info);
  else
    update sadira.teacher_registrations
    set requested_school_info = info, verification_status = 'pending', reviewed_by = null, reviewed_at = null, review_note = null
    where id = existing.id;
  end if;
  update sadira.profiles set display_name = dname, account_status = 'pending', updated_at = now() where user_id = auth.uid();
  return jsonb_build_object('ok', true, 'status', 'pending');
end;
$$;

create or replace function public.teacher_dashboard() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not sadira.is_active_teacher() then
    raise exception 'Akun guru belum aktif.' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'classes', coalesce((
      select jsonb_agg(jsonb_build_object('class_id', c.id, 'class_name', c.class_name, 'academic_year', c.academic_year, 'school_name', s.name)
                       order by s.name, c.class_name)
      from sadira.teacher_assignments a
      join sadira.classes c on c.id = a.class_id and c.school_id = a.school_id
      join sadira.schools s on s.id = c.school_id
      where a.teacher_user_id = auth.uid() and c.status = 'active' and s.status = 'active'), '[]'::jsonb),
    'sessions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'session_id', qs.id, 'class_id', qs.class_id, 'class_name', c.class_name, 'session_date', qs.session_date,
        'status', case when qs.status in ('draft', 'open', 'paused') and qs.expires_at <= now() then 'expired' else qs.status end,
        'expires_at', qs.expires_at, 'issued', qs.last_queue_number,
        'waiting', (select count(*) from sadira.queue_tickets t where t.session_id = qs.id and t.status = 'waiting'))
        order by qs.session_date desc, qs.created_at desc)
      from sadira.queue_sessions qs
      join sadira.classes c on c.id = qs.class_id
      where sadira.can_manage_class(qs.class_id) and qs.session_date >= sadira.today() - 30), '[]'::jsonb));
end;
$$;

create or replace function public.teacher_session_create(p_class_id uuid, p_session_date date, p_hours integer, p_max_tickets integer)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  c sadira.classes;
  code text := sadira.random_code(12);
  sid uuid;
  exp timestamptz;
begin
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
  exp := greatest(now(), p_session_date::timestamp at time zone 'Asia/Jakarta') + make_interval(hours => p_hours);
  insert into sadira.queue_sessions (school_id, class_id, session_date, status, event_code_hash, expires_at, max_tickets, created_by)
  values (c.school_id, c.id, p_session_date, 'open', sadira.sha(code), exp, p_max_tickets, auth.uid())
  returning id into sid;
  insert into sadira.queue_session_codes (session_id, event_code) values (sid, code);
  insert into sadira.queue_events (session_id, event_type, actor_user_id) values (sid, 'session_open', auth.uid());
  return jsonb_build_object('ok', true, 'session_id', sid, 'code', code, 'expires_at', exp);
end;
$$;

create or replace function public.teacher_session_detail(p_session_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform sadira.require_teacher_session(p_session_id);
  perform sadira.expire_if_needed(p_session_id);
  return (
    select jsonb_build_object(
      'session_id', qs.id, 'class_name', c.class_name, 'academic_year', c.academic_year, 'school_name', s.name,
      'session_date', qs.session_date, 'status', qs.status, 'expires_at', qs.expires_at,
      'issued', qs.last_queue_number, 'max_tickets', qs.max_tickets,
      'code', case when qs.status in ('open', 'paused') then sc.event_code else null end,
      'tickets', coalesce((
        select jsonb_agg(jsonb_build_object(
          'ticket_id', t.id, 'queue_number', t.queue_number, 'label', coalesce(t.minimal_parent_fields ->> 'label', ''),
          'status', t.status, 'created_at', t.created_at, 'updated_at', t.updated_at) order by t.queue_number)
        from sadira.queue_tickets t where t.session_id = qs.id), '[]'::jsonb))
    from sadira.queue_sessions qs
    join sadira.classes c on c.id = qs.class_id
    join sadira.schools s on s.id = qs.school_id
    left join sadira.queue_session_codes sc on sc.session_id = qs.id
    where qs.id = p_session_id
  );
end;
$$;

create or replace function sadira.ticket_transition_allowed(p_from text, p_to text) returns boolean
language sql immutable set search_path = '' as $$
  select case p_from
    when 'waiting' then p_to in ('called', 'skipped', 'cancelled')
    when 'called' then p_to in ('serving', 'completed', 'skipped', 'waiting', 'cancelled')
    when 'serving' then p_to in ('completed', 'skipped', 'cancelled')
    when 'skipped' then p_to in ('waiting', 'called', 'cancelled')
    else false
  end
$$;

create or replace function public.teacher_call_next(p_session_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  t sadira.queue_tickets;
begin
  perform sadira.require_teacher_session(p_session_id);
  perform 1 from sadira.queue_sessions where id = p_session_id for update;
  if exists (select 1 from sadira.queue_tickets where session_id = p_session_id and status in ('called', 'serving')) then
    raise exception 'Selesaikan, lewati, atau kembalikan tiket yang sedang dipanggil terlebih dahulu.';
  end if;
  select * into t from sadira.queue_tickets
  where session_id = p_session_id and status = 'waiting'
  order by queue_number limit 1 for update;
  if not found then
    raise exception 'Tidak ada tiket yang menunggu.';
  end if;
  update sadira.queue_tickets set status = 'called', updated_at = now() where id = t.id;
  insert into sadira.queue_events (ticket_id, session_id, event_type, actor_user_id) values (t.id, p_session_id, 'called', auth.uid());
  return jsonb_build_object('ok', true, 'ticket_id', t.id, 'queue_number', t.queue_number, 'status', 'called');
end;
$$;

create or replace function public.teacher_update_ticket(p_ticket_id uuid, p_status text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  t sadira.queue_tickets;
begin
  select * into t from sadira.queue_tickets where id = p_ticket_id;
  if not found then
    raise exception 'Tiket tidak ditemukan.';
  end if;
  perform sadira.require_teacher_session(t.session_id);
  perform 1 from sadira.queue_sessions where id = t.session_id for update;
  select * into t from sadira.queue_tickets where id = p_ticket_id for update;
  if not sadira.ticket_transition_allowed(t.status, p_status) then
    raise exception 'Perubahan status dari % ke % tidak diizinkan.', t.status, coalesce(p_status, '-');
  end if;
  if p_status = 'called' and exists (
    select 1 from sadira.queue_tickets where session_id = t.session_id and status in ('called', 'serving') and id <> t.id
  ) then
    raise exception 'Masih ada tiket lain yang sedang dipanggil.';
  end if;
  update sadira.queue_tickets set status = p_status, updated_at = now() where id = t.id;
  insert into sadira.queue_events (ticket_id, session_id, event_type, actor_user_id) values (t.id, t.session_id, p_status, auth.uid());
  return jsonb_build_object('ok', true, 'ticket_id', t.id, 'queue_number', t.queue_number, 'status', p_status);
end;
$$;

create or replace function public.teacher_session_set_status(p_session_id uuid, p_status text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  s sadira.queue_sessions;
begin
  perform sadira.require_teacher_session(p_session_id);
  perform sadira.expire_if_needed(p_session_id);
  select * into s from sadira.queue_sessions where id = p_session_id for update;
  if p_status not in ('open', 'paused') then
    raise exception 'Status sesi tidak valid.';
  end if;
  if s.status not in ('open', 'paused') then
    raise exception 'Sesi sudah ditutup atau kedaluwarsa.';
  end if;
  update sadira.queue_sessions set status = p_status where id = p_session_id;
  insert into sadira.queue_events (session_id, event_type, actor_user_id) values (p_session_id, 'session_' || p_status, auth.uid());
  return jsonb_build_object('ok', true, 'status', p_status);
end;
$$;

create or replace function public.close_session(p_session_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  admin boolean := false;
begin
  if not sadira.can_manage_session(p_session_id) then
    perform sadira.require_admin();
    admin := true;
  end if;
  update sadira.queue_sessions set status = 'closed', closed_at = now()
  where id = p_session_id and status in ('draft', 'open', 'paused', 'expired');
  if not found then
    raise exception 'Sesi tidak ditemukan atau sudah ditutup.';
  end if;
  delete from sadira.queue_session_codes where session_id = p_session_id;
  insert into sadira.queue_events (session_id, event_type, actor_user_id) values (p_session_id, 'session_closed', auth.uid());
  if admin then
    perform sadira.audit('close_session', 'queue_session', p_session_id::text, '{}'::jsonb);
  end if;
  return jsonb_build_object('ok', true, 'status', 'closed');
end;
$$;

create or replace function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform sadira.require_admin();
  return jsonb_build_object(
    'registrations', coalesce((
      select jsonb_agg(jsonb_build_object(
        'registration_id', r.id, 'user_id', r.user_id, 'display_name', p.display_name, 'email', u.email,
        'requested', r.requested_school_info, 'status', r.verification_status, 'created_at', r.created_at)
        order by r.created_at)
      from sadira.teacher_registrations r
      join sadira.profiles p on p.user_id = r.user_id
      left join auth.users u on u.id = r.user_id
      where r.verification_status = 'pending'), '[]'::jsonb),
    'schools', coalesce((
      select jsonb_agg(jsonb_build_object('school_id', s.id, 'name', s.name, 'school_code', s.school_code, 'status', s.status) order by s.name)
      from sadira.schools s), '[]'::jsonb),
    'classes', coalesce((
      select jsonb_agg(jsonb_build_object('class_id', c.id, 'school_id', c.school_id, 'class_name', c.class_name,
        'academic_year', c.academic_year, 'status', c.status) order by c.academic_year desc, c.class_name)
      from sadira.classes c), '[]'::jsonb),
    'teachers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'user_id', p.user_id, 'display_name', p.display_name, 'account_status', p.account_status,
        'class_ids', coalesce((select jsonb_agg(a.class_id) from sadira.teacher_assignments a where a.teacher_user_id = p.user_id), '[]'::jsonb))
        order by p.display_name)
      from sadira.profiles p
      where p.role = 'teacher' and p.account_status <> 'pending'), '[]'::jsonb));
end;
$$;

create or replace function public.admin_school_save(p_school_id uuid, p_name text, p_school_code text, p_status text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  sid uuid;
  nm text := sadira.clean_text(p_name, 120);
  cd text := upper(sadira.clean_text(p_school_code, 20));
begin
  perform sadira.require_admin();
  if coalesce(p_status, '') not in ('active', 'inactive') then
    raise exception 'Status sekolah tidak valid.';
  end if;
  if p_school_id is null then
    insert into sadira.schools (name, school_code, status) values (nm, cd, p_status) returning id into sid;
  else
    update sadira.schools set name = nm, school_code = cd, status = p_status where id = p_school_id returning id into sid;
    if sid is null then
      raise exception 'Sekolah tidak ditemukan.';
    end if;
  end if;
  perform sadira.audit('school_save', 'school', sid::text, jsonb_build_object('status', p_status));
  return jsonb_build_object('ok', true, 'school_id', sid);
end;
$$;

create or replace function public.admin_class_save(p_class_id uuid, p_school_id uuid, p_class_name text, p_academic_year text, p_status text)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  cid uuid;
begin
  perform sadira.require_admin();
  if coalesce(p_status, '') not in ('active', 'archived') then
    raise exception 'Status kelas tidak valid.';
  end if;
  if p_class_id is null then
    insert into sadira.classes (school_id, class_name, academic_year, status)
    values (p_school_id, sadira.clean_text(p_class_name, 60), sadira.clean_text(p_academic_year, 9), p_status)
    returning id into cid;
  else
    update sadira.classes
    set class_name = sadira.clean_text(p_class_name, 60), academic_year = sadira.clean_text(p_academic_year, 9), status = p_status
    where id = p_class_id and school_id = p_school_id returning id into cid;
    if cid is null then
      raise exception 'Kelas tidak ditemukan pada sekolah tersebut.';
    end if;
  end if;
  perform sadira.audit('class_save', 'class', cid::text, jsonb_build_object('school_id', p_school_id, 'status', p_status));
  return jsonb_build_object('ok', true, 'class_id', cid);
end;
$$;

create or replace function public.admin_review_registration(p_registration_id uuid, p_decision text, p_school_id uuid, p_class_ids uuid[], p_note text)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  r sadira.teacher_registrations;
  cid uuid;
begin
  perform sadira.require_admin();
  select * into r from sadira.teacher_registrations where id = p_registration_id for update;
  if not found then
    raise exception 'Pendaftaran tidak ditemukan.';
  end if;
  if r.verification_status <> 'pending' then
    raise exception 'Pendaftaran ini sudah diproses.';
  end if;
  if p_decision = 'approve' then
    if p_school_id is null or not exists (select 1 from sadira.schools where id = p_school_id and status = 'active') then
      raise exception 'Pilih sekolah aktif untuk guru ini.';
    end if;
    if coalesce(array_length(p_class_ids, 1), 0) = 0 then
      raise exception 'Pilih minimal satu kelas.';
    end if;
    foreach cid in array p_class_ids loop
      if not exists (select 1 from sadira.classes where id = cid and school_id = p_school_id and status = 'active') then
        raise exception 'Kelas tidak sesuai dengan sekolah yang dipilih.';
      end if;
      insert into sadira.teacher_assignments (teacher_user_id, school_id, class_id, assigned_by)
      values (r.user_id, p_school_id, cid, auth.uid())
      on conflict (teacher_user_id, class_id) do nothing;
    end loop;
    update sadira.teacher_registrations
    set verification_status = 'approved', reviewed_by = auth.uid(), reviewed_at = now(), review_note = sadira.clean_text(p_note, 300)
    where id = r.id;
    update sadira.profiles set account_status = 'active', updated_at = now() where user_id = r.user_id and role = 'teacher';
  elsif p_decision = 'reject' then
    update sadira.teacher_registrations
    set verification_status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now(), review_note = sadira.clean_text(p_note, 300)
    where id = r.id;
    update sadira.profiles set account_status = 'rejected', updated_at = now() where user_id = r.user_id and role = 'teacher';
  else
    raise exception 'Keputusan tidak valid.';
  end if;
  perform sadira.audit('registration_' || p_decision, 'teacher', r.user_id::text,
    jsonb_build_object('school_id', p_school_id, 'class_count', coalesce(array_length(p_class_ids, 1), 0)));
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.admin_set_account_status(p_user_id uuid, p_status text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform sadira.require_admin();
  if coalesce(p_status, '') not in ('active', 'suspended', 'rejected') then
    raise exception 'Status akun tidak valid.';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'Admin tidak dapat mengubah status akunnya sendiri.';
  end if;
  update sadira.profiles set account_status = p_status, updated_at = now()
  where user_id = p_user_id and role = 'teacher';
  if not found then
    raise exception 'Akun guru tidak ditemukan.';
  end if;
  perform sadira.audit('account_' || p_status, 'teacher', p_user_id::text, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.admin_assign_class(p_user_id uuid, p_class_id uuid, p_assign boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  c sadira.classes;
begin
  perform sadira.require_admin();
  select * into c from sadira.classes where id = p_class_id;
  if not found then
    raise exception 'Kelas tidak ditemukan.';
  end if;
  if not exists (select 1 from sadira.profiles where user_id = p_user_id and role = 'teacher') then
    raise exception 'Akun guru tidak ditemukan.';
  end if;
  if coalesce(p_assign, false) then
    insert into sadira.teacher_assignments (teacher_user_id, school_id, class_id, assigned_by)
    values (p_user_id, c.school_id, c.id, auth.uid())
    on conflict (teacher_user_id, class_id) do nothing;
  else
    delete from sadira.teacher_assignments where teacher_user_id = p_user_id and class_id = p_class_id;
  end if;
  perform sadira.audit(case when p_assign then 'assign_class' else 'unassign_class' end, 'teacher', p_user_id::text,
    jsonb_build_object('class_id', p_class_id));
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.admin_purge_old_data(p_days integer) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  n integer;
begin
  perform sadira.require_admin();
  if coalesce(p_days, 0) not between 7 and 3650 then
    raise exception 'Masa retensi harus 7–3650 hari.';
  end if;
  delete from sadira.queue_sessions
  where session_date < sadira.today() - p_days and status in ('closed', 'expired');
  get diagnostics n = row_count;
  delete from sadira.rate_limits where window_start < now() - interval '1 day';
  perform sadira.audit('purge_old_data', 'queue_session', null, jsonb_build_object('days', p_days, 'deleted_sessions', n));
  return jsonb_build_object('ok', true, 'deleted_sessions', n);
end;
$$;

revoke all on all tables in schema sadira from public, anon, authenticated;
revoke all on all sequences in schema sadira from public, anon, authenticated;
revoke all on all functions in schema sadira from public, anon, authenticated;
grant usage on schema sadira to authenticated;
grant execute on function sadira.is_super_admin() to authenticated;
grant execute on function sadira.is_active_teacher() to authenticated;
grant execute on function sadira.can_manage_class(uuid) to authenticated;
grant execute on function sadira.can_manage_session(uuid) to authenticated;

revoke all on function public.public_session_info(uuid, text) from public;
revoke all on function public.public_ticket_create(uuid, text, text, boolean, text) from public;
revoke all on function public.public_ticket_status(text) from public;
revoke all on function public.my_profile() from public;
revoke all on function public.register_teacher(text, text, text, text, text) from public;
revoke all on function public.teacher_dashboard() from public;
revoke all on function public.teacher_session_create(uuid, date, integer, integer) from public;
revoke all on function public.teacher_session_detail(uuid) from public;
revoke all on function public.teacher_call_next(uuid) from public;
revoke all on function public.teacher_update_ticket(uuid, text) from public;
revoke all on function public.teacher_session_set_status(uuid, text) from public;
revoke all on function public.close_session(uuid) from public;
revoke all on function public.admin_overview() from public;
revoke all on function public.admin_school_save(uuid, text, text, text) from public;
revoke all on function public.admin_class_save(uuid, uuid, text, text, text) from public;
revoke all on function public.admin_review_registration(uuid, text, uuid, uuid[], text) from public;
revoke all on function public.admin_set_account_status(uuid, text) from public;
revoke all on function public.admin_assign_class(uuid, uuid, boolean) from public;
revoke all on function public.admin_purge_old_data(integer) from public;

grant execute on function public.public_session_info(uuid, text) to anon, authenticated;
grant execute on function public.public_ticket_create(uuid, text, text, boolean, text) to anon, authenticated;
grant execute on function public.public_ticket_status(text) to anon, authenticated;
grant execute on function public.my_profile() to authenticated;
grant execute on function public.register_teacher(text, text, text, text, text) to authenticated;
grant execute on function public.teacher_dashboard() to authenticated;
grant execute on function public.teacher_session_create(uuid, date, integer, integer) to authenticated;
grant execute on function public.teacher_session_detail(uuid) to authenticated;
grant execute on function public.teacher_call_next(uuid) to authenticated;
grant execute on function public.teacher_update_ticket(uuid, text) to authenticated;
grant execute on function public.teacher_session_set_status(uuid, text) to authenticated;
grant execute on function public.close_session(uuid) to authenticated;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_school_save(uuid, text, text, text) to authenticated;
grant execute on function public.admin_class_save(uuid, uuid, text, text, text) to authenticated;
grant execute on function public.admin_review_registration(uuid, text, uuid, uuid[], text) to authenticated;
grant execute on function public.admin_set_account_status(uuid, text) to authenticated;
grant execute on function public.admin_assign_class(uuid, uuid, boolean) to authenticated;
grant execute on function public.admin_purge_old_data(integer) to authenticated;
