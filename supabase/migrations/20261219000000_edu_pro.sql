create schema if not exists edu;
revoke all on schema edu from public, anon, authenticated;

create table if not exists edu.plans (
  code text primary key check (code ~ '^[a-z0-9]{3,20}$'),
  name text not null,
  seats integer not null check (seats between 1 and 100),
  monthly_price integer not null check (monthly_price > 0),
  features text[] not null,
  docs_limit integer not null check (docs_limit >= 0),
  storage_mb integer not null check (storage_mb >= 0),
  submissions_month integer not null check (submissions_month >= 0),
  sort integer not null default 0,
  active boolean not null default true
);
insert into edu.plans (code, name, seats, monthly_price, features, docs_limit, storage_mb, submissions_month, sort) values
  ('studio', 'PRO Studio', 1, 39000, array['studio'], 30, 1024, 300, 1),
  ('complete', 'PRO Guru Complete', 1, 69000, array['studio', 'hadir'], 60, 2048, 600, 2),
  ('school10', 'PRO Sekolah 10', 10, 599000, array['studio', 'hadir'], 60, 2048, 600, 3),
  ('school30', 'PRO Sekolah 30', 30, 1599000, array['studio', 'hadir'], 60, 2048, 600, 4)
on conflict (code) do nothing;

create table if not exists edu.schools (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 3 and 120),
  created_at timestamptz not null default now()
);
create index if not exists edu_schools_owner_idx on edu.schools (owner_id);

create table if not exists edu.seats (
  school_id uuid not null references edu.schools (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (school_id, user_id)
);
create index if not exists edu_seats_user_idx on edu.seats (user_id);

create table if not exists edu.invites (
  school_id uuid not null references edu.schools (id) on delete cascade,
  email text not null check (email = lower(email) and char_length(email) <= 200 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  created_at timestamptz not null default now(),
  primary key (school_id, email)
);
create index if not exists edu_invites_email_idx on edu.invites (email);

create table if not exists edu.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^EDU-[A-Z0-9]{6}$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  school_id uuid references edu.schools (id) on delete set null,
  idempotency_key text not null check (idempotency_key ~ '^[A-Za-z0-9-]{16,64}$'),
  plan_code text not null references edu.plans (code),
  period text not null check (period in ('semester', 'year')),
  months integer not null check (months in (6, 12)),
  base_amount integer not null check (base_amount > 0),
  unique_code integer not null check (unique_code between 500 and 999),
  total_amount integer not null check (total_amount = base_amount + unique_code),
  status text not null default 'pending' check (status in ('pending', 'submitted', 'paid', 'rejected', 'cancelled', 'expired')),
  sender_name text check (sender_name is null or char_length(sender_name) <= 80),
  transfer_date date,
  submitted_at timestamptz,
  verified_by_email text,
  verified_at timestamptz,
  review_note text check (review_note is null or char_length(review_note) <= 300),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  unique (user_id, idempotency_key)
);
create unique index if not exists edu_orders_open_amount_idx on edu.orders (total_amount) where status in ('pending', 'submitted');
create index if not exists edu_orders_user_idx on edu.orders (user_id, created_at desc);
create index if not exists edu_orders_status_idx on edu.orders (status, created_at);

create table if not exists edu.subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete cascade,
  school_id uuid references edu.schools (id) on delete cascade,
  plan_code text not null references edu.plans (code),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  order_id uuid unique references edu.orders (id),
  grant_key text unique check (grant_key is null or grant_key ~ '^[A-Za-z0-9-]{16,64}$'),
  actor_email text,
  note text check (note is null or char_length(note) <= 300),
  created_at timestamptz not null default now(),
  check (num_nonnulls(user_id, school_id) = 1),
  check (ends_at > starts_at),
  check (num_nonnulls(order_id, grant_key) = 1)
);
create index if not exists edu_subs_user_idx on edu.subscriptions (user_id, ends_at desc) where user_id is not null;
create index if not exists edu_subs_school_idx on edu.subscriptions (school_id, ends_at desc) where school_id is not null;

alter table edu.plans enable row level security;
alter table edu.schools enable row level security;
alter table edu.seats enable row level security;
alter table edu.invites enable row level security;
alter table edu.orders enable row level security;
alter table edu.subscriptions enable row level security;
revoke all on all tables in schema edu from public, anon, authenticated;

create or replace function edu.school_capacity(p_school_id uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce(max(p.seats), 1)
  from edu.subscriptions s join edu.plans p on p.code = s.plan_code
  where s.school_id = p_school_id and s.ends_at > now()
$$;

create or replace function edu.entitlement(p_uid uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with mine as (
    select s.plan_code, s.ends_at from edu.subscriptions s where s.user_id = p_uid and s.starts_at <= now()
    union all
    select s.plan_code, s.ends_at from edu.subscriptions s
    join edu.seats t on t.school_id = s.school_id and t.user_id = p_uid
    where s.starts_at <= now()
  ),
  pick as (
    select m.plan_code, max(m.ends_at) as ends_at, p.name, p.features, p.docs_limit, p.storage_mb, p.submissions_month, p.sort
    from mine m join edu.plans p on p.code = m.plan_code
    where m.ends_at > now() - interval '30 days'
    group by m.plan_code, p.name, p.features, p.docs_limit, p.storage_mb, p.submissions_month, p.sort
    order by (max(m.ends_at) > now()) desc, cardinality(p.features) desc, p.docs_limit desc, max(m.ends_at) desc
    limit 1
  )
  select coalesce((
    select jsonb_build_object(
      'status', case when ends_at > now() then 'active' else 'grace' end,
      'plan', plan_code, 'plan_name', name, 'features', to_jsonb(features),
      'docs_limit', docs_limit, 'storage_mb', storage_mb, 'submissions_month', submissions_month,
      'valid_until', ends_at, 'grace_until', ends_at + interval '30 days')
    from pick),
    jsonb_build_object('status', 'none', 'plan', null, 'features', '[]'::jsonb, 'docs_limit', 0, 'storage_mb', 0, 'submissions_month', 0))
$$;

create or replace function edu.has_feature(p_uid uuid, p_feature text) returns boolean
language sql stable security definer set search_path = '' as $$
  select e ->> 'status' = 'active' and e -> 'features' ? p_feature from (select edu.entitlement(p_uid) e) x
$$;

create or replace function edu.expire_orders() returns void
language sql volatile security definer set search_path = '' as $$
  update edu.orders set status = 'expired' where status = 'pending' and expires_at <= now()
$$;

create or replace function edu.order_json(o edu.orders) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'order_id', o.id, 'reference', o.reference, 'plan', o.plan_code, 'period', o.period, 'months', o.months,
    'school_id', o.school_id, 'base_amount', o.base_amount, 'unique_code', o.unique_code, 'total_amount', o.total_amount,
    'status', o.status, 'sender_name', o.sender_name, 'transfer_date', o.transfer_date, 'submitted_at', o.submitted_at,
    'verified_at', o.verified_at, 'review_note', o.review_note, 'created_at', o.created_at, 'expires_at', o.expires_at)
$$;

create or replace function edu.plans_json() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'seats', seats, 'monthly_price', monthly_price,
    'semester_price', monthly_price * 6, 'year_price', monthly_price * 10, 'features', to_jsonb(features),
    'docs_limit', docs_limit, 'storage_mb', storage_mb, 'submissions_month', submissions_month) order by sort), '[]'::jsonb)
  from edu.plans where active;
$$;

create or replace function edu.my_email() returns text
language sql stable security definer set search_path = '' as $$
  select lower(email) from auth.users where id = auth.uid()
$$;

create or replace function public.edu_me() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  em text := edu.my_email();
  inv record;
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
  return jsonb_build_object(
    'email', em,
    'entitlement', edu.entitlement(uid),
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

create or replace function public.edu_order_create(p_plan text, p_period text, p_school_id uuid, p_school_name text, p_idempotency_key text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  o edu.orders;
  pl edu.plans;
  sid uuid := p_school_id;
  mon integer;
  base integer;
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
  select * into pl from edu.plans where code = p_plan and active;
  if not found then
    raise exception 'Paket tidak ditemukan.';
  end if;
  if p_period not in ('semester', 'year') then
    raise exception 'Pilih periode semester atau tahunan.';
  end if;
  mon := case when p_period = 'year' then 12 else 6 end;
  base := pl.monthly_price * case when p_period = 'year' then 10 else 6 end;
  if not sadira.hit_limit('edu-order', uid::text, 10, 3600) then
    raise exception 'Terlalu banyak permintaan tagihan. Coba lagi nanti.';
  end if;
  perform edu.expire_orders();
  if (select count(*) from edu.orders where user_id = uid and status in ('pending', 'submitted')) >= 3 then
    raise exception 'Masih ada 3 tagihan yang belum selesai. Selesaikan atau batalkan dulu.';
  end if;
  if pl.seats > 1 then
    if sid is not null then
      if not exists (select 1 from edu.schools where id = sid and owner_id = uid) then
        raise exception 'Sekolah tidak ditemukan atau bukan milik Anda.' using errcode = '42501';
      end if;
    else
      if char_length(btrim(coalesce(p_school_name, ''))) < 3 then
        raise exception 'Isi nama sekolah (minimal 3 karakter).';
      end if;
      if (select count(*) from edu.schools where owner_id = uid) >= 5 then
        raise exception 'Batas 5 sekolah per akun tercapai.';
      end if;
      insert into edu.schools (owner_id, name) values (uid, left(btrim(p_school_name), 120)) returning id into sid;
      insert into edu.seats (school_id, user_id) values (sid, uid);
    end if;
  else
    sid := null;
  end if;
  loop
    tries := tries + 1;
    begin
      insert into edu.orders (reference, user_id, school_id, idempotency_key, plan_code, period, months, base_amount, unique_code, total_amount, expires_at)
      select 'EDU-' || sadira.random_code(6), uid, sid, p_idempotency_key, pl.code, p_period, mon, base, c.code, base + c.code, now() + interval '72 hours'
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
  return edu.order_json(o) || jsonb_build_object('replayed', false);
end;
$$;

create or replace function public.edu_order_submit(p_order_id uuid, p_sender_name text, p_transfer_date date) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  o edu.orders;
begin
  select * into o from edu.orders where id = p_order_id and user_id = auth.uid() for update;
  if not found then
    raise exception 'Tagihan tidak ditemukan.' using errcode = '42501';
  end if;
  if o.status = 'submitted' then
    return edu.order_json(o) || jsonb_build_object('replayed', true);
  end if;
  if o.status <> 'pending' or o.expires_at <= now() then
    raise exception 'Tagihan ini tidak bisa dikonfirmasi lagi. Buat tagihan baru.';
  end if;
  if char_length(btrim(coalesce(p_sender_name, ''))) < 2 then
    raise exception 'Isi nama pemilik rekening pengirim.';
  end if;
  if p_transfer_date is null or p_transfer_date > (now() at time zone 'Asia/Jakarta')::date or p_transfer_date < o.created_at::date - 1 then
    raise exception 'Tanggal transfer tidak valid.';
  end if;
  update edu.orders set status = 'submitted', sender_name = left(btrim(p_sender_name), 80), transfer_date = p_transfer_date, submitted_at = now()
  where id = o.id returning * into o;
  return edu.order_json(o) || jsonb_build_object('replayed', false);
end;
$$;

create or replace function public.edu_order_cancel(p_order_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  o edu.orders;
begin
  select * into o from edu.orders where id = p_order_id and user_id = auth.uid() for update;
  if not found then
    raise exception 'Tagihan tidak ditemukan.' using errcode = '42501';
  end if;
  if o.status = 'cancelled' then
    return edu.order_json(o);
  end if;
  if o.status not in ('pending', 'submitted') then
    raise exception 'Tagihan ini sudah selesai diproses.';
  end if;
  update edu.orders set status = 'cancelled' where id = o.id returning * into o;
  return edu.order_json(o);
end;
$$;

create or replace function public.edu_seat_invite(p_school_id uuid, p_email text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  em text := lower(btrim(coalesce(p_email, '')));
  uid uuid;
begin
  if not exists (select 1 from edu.schools where id = p_school_id and owner_id = auth.uid()) then
    raise exception 'Sekolah tidak ditemukan atau bukan milik Anda.' using errcode = '42501';
  end if;
  if char_length(em) > 200 or em !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Alamat email tidak valid.';
  end if;
  if not sadira.hit_limit('edu-invite', auth.uid()::text, 60, 3600) then
    raise exception 'Terlalu banyak undangan. Coba lagi nanti.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('edu-school:' || p_school_id::text, 0));
  if exists (select 1 from edu.seats t join auth.users u on u.id = t.user_id where t.school_id = p_school_id and lower(u.email) = em)
     or exists (select 1 from edu.invites where school_id = p_school_id and email = em) then
    return jsonb_build_object('ok', true, 'replayed', true);
  end if;
  if (select count(*) from edu.seats where school_id = p_school_id) + (select count(*) from edu.invites where school_id = p_school_id)
     >= edu.school_capacity(p_school_id) then
    raise exception 'Kursi guru sudah penuh untuk paket sekolah ini.';
  end if;
  select id into uid from auth.users where lower(email) = em limit 1;
  if uid is not null then
    insert into edu.seats (school_id, user_id) values (p_school_id, uid) on conflict do nothing;
    return jsonb_build_object('ok', true, 'added', true);
  end if;
  insert into edu.invites (school_id, email) values (p_school_id, em);
  return jsonb_build_object('ok', true, 'invited', true);
end;
$$;

create or replace function public.edu_seat_remove(p_school_id uuid, p_email text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  em text := lower(btrim(coalesce(p_email, '')));
  own uuid;
begin
  select owner_id into own from edu.schools where id = p_school_id;
  if own is null or own <> auth.uid() then
    raise exception 'Sekolah tidak ditemukan atau bukan milik Anda.' using errcode = '42501';
  end if;
  delete from edu.invites where school_id = p_school_id and email = em;
  delete from edu.seats t using auth.users u
  where t.school_id = p_school_id and u.id = t.user_id and lower(u.email) = em and t.user_id <> own;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function edu.affected_users(p_user uuid, p_school uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(distinct x), '[]'::jsonb) from (
    select p_user as x where p_user is not null
    union all select user_id from edu.seats where school_id = p_school
  ) t where x is not null
$$;

create or replace function edu.admin_overview() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'orders', coalesce((select jsonb_agg(edu.order_json(o) || jsonb_build_object('email', lower(u.email), 'school_name', s.name, 'plan_name', p.name) order by (o.status = 'submitted') desc, o.created_at desc)
      from (select * from edu.orders where status in ('pending', 'submitted') or created_at > now() - interval '60 days' order by created_at desc limit 100) o
      join auth.users u on u.id = o.user_id join edu.plans p on p.code = o.plan_code
      left join edu.schools s on s.id = o.school_id), '[]'::jsonb),
    'active', coalesce((select jsonb_object_agg(plan_code, n) from (
      select plan_code, count(*) n from edu.subscriptions where starts_at <= now() and ends_at > now() group by plan_code) a), '{}'::jsonb),
    'recent', coalesce((select jsonb_agg(jsonb_build_object('plan', s.plan_code, 'email', lower(u.email), 'school_name', sc.name,
        'starts_at', s.starts_at, 'ends_at', s.ends_at, 'source', case when s.order_id is null then 'grant' else 'order' end, 'note', s.note) order by s.created_at desc)
      from (select * from edu.subscriptions order by created_at desc limit 30) s
      left join auth.users u on u.id = s.user_id left join edu.schools sc on sc.id = s.school_id), '[]'::jsonb),
    'plans', (select jsonb_agg(jsonb_build_object('code', code, 'name', name, 'seats', seats) order by sort) from edu.plans where active))
$$;

create or replace function edu.add_subscription(p_user uuid, p_school uuid, p_plan text, p_months integer, p_days integer, p_order uuid, p_grant text, p_actor text, p_note text) returns timestamptz
language plpgsql volatile security definer set search_path = '' as $$
declare
  st timestamptz;
  en timestamptz;
begin
  perform pg_advisory_xact_lock(hashtextextended('edu-sub:' || coalesce(p_user::text, p_school::text), 0));
  select greatest(now(), coalesce(max(ends_at), now())) into st from edu.subscriptions
  where plan_code = p_plan and ((p_user is not null and user_id = p_user) or (p_school is not null and school_id = p_school));
  en := case when p_months is not null then st + make_interval(months => p_months) else st + make_interval(days => p_days) end;
  insert into edu.subscriptions (user_id, school_id, plan_code, starts_at, ends_at, order_id, grant_key, actor_email, note)
  values (p_user, p_school, p_plan, st, en, p_order, p_grant, p_actor, p_note);
  return en;
end;
$$;

create or replace function public.server_edu(p_actor_email text, p_action text, p_args jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  a jsonb := coalesce(p_args, '{}'::jsonb);
  actor text := lower(btrim(coalesce(p_actor_email, '')));
  o edu.orders;
  pl edu.plans;
  uid uuid;
  en timestamptz;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Akses server ditolak.' using errcode = '42501';
  end if;
  if char_length(actor) > 200 or actor !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Identitas admin tidak valid.' using errcode = '22023';
  end if;
  if jsonb_typeof(a) <> 'object' then
    raise exception 'Argumen tidak valid.' using errcode = '22023';
  end if;

  if p_action = 'plans' then
    return jsonb_build_object('plans', edu.plans_json(), 'sadira_price', sadira.price_per_use());
  elsif p_action = 'entitlement' then
    return edu.entitlement((a ->> 'user_id')::uuid);
  elsif p_action = 'summary' then
    perform edu.expire_orders();
    return jsonb_build_object('payments_waiting', (select count(*) from edu.orders where status = 'submitted'),
      'payments_open', (select count(*) from edu.orders where status in ('pending', 'submitted')));
  elsif p_action = 'overview' then
    perform edu.expire_orders();
    return edu.admin_overview();
  elsif p_action = 'payment_confirm' then
    select * into o from edu.orders where id = (a ->> 'order_id')::uuid for update;
    if not found then
      raise exception 'Tagihan tidak ditemukan.';
    end if;
    if o.status = 'paid' then
      return jsonb_build_object('ok', true, 'replayed', true, 'users', edu.affected_users(case when o.school_id is null then o.user_id end, o.school_id));
    end if;
    if o.status not in ('pending', 'submitted', 'expired') then
      raise exception 'Tagihan ini sudah dibatalkan atau ditolak.';
    end if;
    if o.total_amount <> (a ->> 'expected_total')::integer then
      raise exception 'Nominal tidak cocok dengan tagihan.';
    end if;
    update edu.orders set status = 'paid', verified_by_email = actor, verified_at = now(), review_note = nullif(left(a ->> 'note', 300), '') where id = o.id;
    en := edu.add_subscription(case when o.school_id is null then o.user_id end, o.school_id, o.plan_code, o.months, null, o.id, null, actor, nullif(left(a ->> 'note', 300), ''));
    return jsonb_build_object('ok', true, 'ends_at', en, 'users', edu.affected_users(case when o.school_id is null then o.user_id end, o.school_id));
  elsif p_action = 'payment_reject' then
    update edu.orders set status = 'rejected', verified_by_email = actor, verified_at = now(), review_note = left(a ->> 'note', 300)
    where id = (a ->> 'order_id')::uuid and status in ('pending', 'submitted', 'expired') returning * into o;
    if not found then
      raise exception 'Tagihan tidak ditemukan atau sudah diproses.';
    end if;
    return jsonb_build_object('ok', true);
  elsif p_action = 'grant' then
    select * into pl from edu.plans where code = a ->> 'plan';
    if not found or pl.seats > 1 then
      raise exception 'Pemberian langsung hanya untuk paket satu guru.';
    end if;
    select id into uid from auth.users where lower(email) = lower(a ->> 'email') limit 1;
    if uid is null then
      raise exception 'Akun dengan email itu belum terdaftar. Minta guru masuk sekali dulu.';
    end if;
    if exists (select 1 from edu.subscriptions where grant_key = a ->> 'grant_key') then
      return jsonb_build_object('ok', true, 'replayed', true, 'users', jsonb_build_array(uid));
    end if;
    en := edu.add_subscription(uid, null, pl.code, null, (a ->> 'days')::integer, null, a ->> 'grant_key', actor, left(a ->> 'note', 300));
    return jsonb_build_object('ok', true, 'ends_at', en, 'users', jsonb_build_array(uid));
  elsif p_action = 'ended_users' then
    return coalesce((select jsonb_agg(u) from (
      select u from (
        select user_id u from edu.subscriptions where user_id is not null
        union select t.user_id from edu.seats t
      ) c
      where edu.entitlement(u) ->> 'status' = 'none'
        and (select max(s.ends_at) from edu.subscriptions s
             where s.user_id = c.u or s.school_id in (select school_id from edu.seats where user_id = c.u))
            between now() - interval '150 days' and now() - interval '120 days'
      limit 500) x), '[]'::jsonb);
  end if;
  raise exception 'Aksi tidak dikenal.' using errcode = '22023';
end;
$$;

create or replace function public.hadir_class_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.classes where id = new.id) then
    return new;
  end if;
  if (select count(*) from public.classes where user_id = new.user_id) >= 2 and not edu.has_feature(new.user_id, 'hadir') then
    raise exception 'Hadir gratis maksimal 2 kelas. Tambah kelas tanpa batas dengan PRO Guru Complete atau paket Sekolah di halaman Akun.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
drop trigger if exists hadir_class_limit on public.classes;
create trigger hadir_class_limit before insert on public.classes for each row execute function public.hadir_class_limit();

create or replace function public.teacher_payment_create(p_school_id uuid, p_quantity integer, p_idempotency_key text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  o sadira.payment_orders;
  tries integer := 0;
begin
  if not sadira.is_active_teacher() then
    raise exception 'Akun guru belum aktif.' using errcode = '42501';
  end if;
  if coalesce(p_idempotency_key, '') !~ '^[A-Za-z0-9-]{16,64}$' then
    raise exception 'Kunci permintaan tidak valid. Muat ulang halaman.';
  end if;
  select * into o from sadira.payment_orders where requested_by = auth.uid() and idempotency_key = p_idempotency_key;
  if found then
    return sadira.order_json(o) || jsonb_build_object('replayed', true);
  end if;
  if p_school_id is null or p_school_id not in (select sadira.teacher_schools()) then
    raise exception 'Sekolah tidak ditemukan atau bukan sekolah Anda.' using errcode = '42501';
  end if;
  if coalesce(p_quantity, 0) not between 1 and 20 then
    raise exception 'Jumlah penggunaan harus 1–20.';
  end if;
  if not sadira.hit_limit('payment-create', auth.uid()::text, 10, 3600) then
    raise exception 'Terlalu banyak permintaan pembayaran. Coba lagi nanti.';
  end if;
  perform sadira.expire_orders();
  if (select count(*) from sadira.payment_orders where school_id = p_school_id and status in ('pending', 'submitted')) >= 3 then
    raise exception 'Masih ada 3 tagihan yang belum selesai untuk sekolah ini. Selesaikan atau batalkan dulu.';
  end if;
  loop
    tries := tries + 1;
    begin
      insert into sadira.payment_orders (reference, school_id, requested_by, idempotency_key, quantity, unit_price, unique_code, total_amount, expires_at)
      select 'SDR-' || sadira.random_code(6), p_school_id, auth.uid(), p_idempotency_key, p_quantity, sadira.price_per_use(), c.code,
             p_quantity * sadira.price_per_use() + c.code, now() + interval '72 hours'
      from (select 1 + floor(random() * 499)::integer as code) c
      returning * into o;
      exit;
    exception when unique_violation then
      select * into o from sadira.payment_orders where requested_by = auth.uid() and idempotency_key = p_idempotency_key;
      if found then
        return sadira.order_json(o) || jsonb_build_object('replayed', true);
      end if;
      if tries >= 25 then
        raise exception 'Kode unik pembayaran sedang penuh. Coba lagi beberapa menit lagi.';
      end if;
    end;
  end loop;
  return sadira.order_json(o) || jsonb_build_object('replayed', false);
end;
$$;

revoke all on all functions in schema edu from public, anon, authenticated;
revoke all on function public.edu_me() from public, anon;
revoke all on function public.edu_order_create(text, text, uuid, text, text) from public, anon;
revoke all on function public.edu_order_submit(uuid, text, date) from public, anon;
revoke all on function public.edu_order_cancel(uuid) from public, anon;
revoke all on function public.edu_seat_invite(uuid, text) from public, anon;
revoke all on function public.edu_seat_remove(uuid, text) from public, anon;
revoke all on function public.server_edu(text, text, jsonb) from public, anon, authenticated;
revoke all on function public.hadir_class_limit() from public, anon, authenticated;
grant execute on function public.edu_me() to authenticated;
grant execute on function public.edu_order_create(text, text, uuid, text, text) to authenticated;
grant execute on function public.edu_order_submit(uuid, text, date) to authenticated;
grant execute on function public.edu_order_cancel(uuid) to authenticated;
grant execute on function public.edu_seat_invite(uuid, text) to authenticated;
grant execute on function public.edu_seat_remove(uuid, text) to authenticated;
grant execute on function public.server_edu(text, text, jsonb) to service_role;
