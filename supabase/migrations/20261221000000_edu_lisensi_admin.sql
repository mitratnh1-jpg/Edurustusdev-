create table if not exists edu.audit (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor text not null,
  action text not null check (char_length(action) <= 40),
  user_id uuid,
  school_id uuid,
  order_id uuid,
  detail jsonb not null default '{}'::jsonb
);
create index if not exists edu_audit_at_idx on edu.audit (at desc);
create index if not exists edu_audit_user_idx on edu.audit (user_id, at desc) where user_id is not null;
create index if not exists edu_audit_order_idx on edu.audit (order_id) where order_id is not null;

create table if not exists edu.accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  suspended_at timestamptz,
  reason text check (reason is null or char_length(reason) <= 300),
  actor text,
  updated_at timestamptz not null default now()
);

create table if not exists edu.price_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor text not null,
  plan_code text not null references edu.plans (code),
  before jsonb not null,
  after jsonb not null
);

create table if not exists edu.meta (
  k text primary key,
  v bigint not null
);
insert into edu.meta (k, v) values ('catalog', 1) on conflict (k) do nothing;

alter table edu.audit enable row level security;
alter table edu.accounts enable row level security;
alter table edu.price_log enable row level security;
alter table edu.meta enable row level security;
revoke all on edu.audit, edu.accounts, edu.price_log, edu.meta from public, anon, authenticated;

do $$
declare r record;
begin
  for r in select code, monthly_price from edu.plans where kind = 'app' and code <> 'hadir' and monthly_price = 50000 loop
    update edu.plans set monthly_price = 20000 where code = r.code;
    insert into edu.price_log (actor, plan_code, before, after)
    values ('migrasi', r.code, jsonb_build_object('monthly_price', r.monthly_price), jsonb_build_object('monthly_price', 20000));
    update edu.meta set v = v + 1 where k = 'catalog';
  end loop;
end;
$$;

create or replace function edu.last_end(p_uid uuid) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select max(s.ends_at) from edu.subscriptions s
  where s.user_id = p_uid or s.school_id in (select t.school_id from edu.seats t where t.user_id = p_uid)
$$;

create or replace function edu.ent_base(p_uid uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with src as (
    select s.plan_code, s.ends_at, false as provisional from edu.subscriptions s where s.user_id = p_uid and s.starts_at <= now()
    union all
    select s.plan_code, s.ends_at, false from edu.subscriptions s
    join edu.seats t on t.school_id = s.school_id and t.user_id = p_uid
    where s.starts_at <= now()
    union all
    select i.plan_code, o.submitted_at + interval '3 days', true
    from edu.orders o join edu.order_items i on i.order_id = o.id
    where o.user_id = p_uid and o.status = 'submitted'
      and (select min(x.submitted_at) from edu.orders x where x.user_id = p_uid and x.status = 'submitted') > now() - interval '3 days'
      and not exists (select 1 from edu.orders x where x.user_id = p_uid and x.status in ('rejected', 'cancelled')
                      and x.submitted_at is not null and x.submitted_at > now() - interval '60 days')
  ),
  per as (
    select s.plan_code, max(s.ends_at) as ends_at, bool_and(s.provisional) as provisional
    from src s where s.ends_at > now() - interval '30 days' group by s.plan_code
  ),
  live as (
    select p.*, per.ends_at, per.provisional, per.ends_at > now() as is_on
    from per join edu.plans p on p.code = per.plan_code
  ),
  scope as (
    select * from live where is_on or not exists (select 1 from live where is_on)
  )
  select coalesce((
    select jsonb_build_object(
      'status', case when bool_or(is_on) then 'active' else 'grace' end,
      'plan', (array_agg(code order by cardinality(edu.expand(features)) desc, sort))[1],
      'plan_name', string_agg(name, ' + ' order by sort),
      'features', to_jsonb(edu.expand(array(select distinct unnest(features) from scope))),
      'docs_limit', max(docs_limit), 'storage_mb', max(storage_mb), 'submissions_month', max(submissions_month),
      'valid_until', max(ends_at), 'grace_until', max(ends_at) + interval '30 days',
      'provisional', bool_or(provisional),
      'items', jsonb_agg(jsonb_build_object('plan', code, 'name', name, 'kind', kind, 'features', to_jsonb(edu.expand(features)),
                 'ends_at', ends_at, 'provisional', provisional) order by sort))
    from scope having count(*) > 0),
    jsonb_build_object('status', 'none', 'plan', null, 'features', '[]'::jsonb, 'docs_limit', 0, 'storage_mb', 0,
      'submissions_month', 0, 'provisional', false, 'items', '[]'::jsonb))
$$;

create or replace function edu.entitlement(p_uid uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  e jsonb;
  le timestamptz;
begin
  if exists (select 1 from edu.accounts where user_id = p_uid and suspended_at is not null) then
    e := jsonb_build_object('status', 'none', 'plan', null, 'features', '[]'::jsonb, 'docs_limit', 0, 'storage_mb', 0,
      'submissions_month', 0, 'provisional', false, 'items', '[]'::jsonb, 'suspended', true);
  else
    e := edu.ent_base(p_uid);
  end if;
  if e ->> 'status' <> 'active' then
    le := edu.last_end(p_uid);
    if le is not null and le + interval '120 days' > now() then
      e := e || jsonb_build_object('delete_at', le + interval '120 days');
    end if;
  end if;
  return e;
end;
$$;

create or replace function edu.audit_order() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return new;
  end if;
  insert into edu.audit (actor, action, user_id, order_id, detail)
  values (coalesce(case when new.status in ('paid', 'rejected') then new.verified_by_email end, edu.my_email(), 'system'),
    'order_' || new.status, new.user_id, new.id,
    jsonb_build_object('from', case when tg_op = 'UPDATE' then old.status end, 'to', new.status, 'total', new.total_amount, 'reference', new.reference));
  return new;
end;
$$;
drop trigger if exists edu_orders_audit on edu.orders;
create trigger edu_orders_audit after insert or update of status on edu.orders for each row execute function edu.audit_order();

create or replace function edu.order_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from edu.accounts where user_id = new.user_id and suspended_at is not null) then
    raise exception 'Akun ini sedang ditangguhkan. Hubungi admin Rutusdev Edu.' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists edu_orders_guard on edu.orders;
create trigger edu_orders_guard before insert on edu.orders for each row execute function edu.order_guard();

create or replace function edu.audit_seat() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r edu.seats := case when tg_op = 'DELETE' then old else new end;
begin
  insert into edu.audit (actor, action, user_id, school_id)
  values (coalesce(edu.my_email(), 'system'), case when tg_op = 'DELETE' then 'seat_remove' else 'seat_add' end, r.user_id, r.school_id);
  return null;
end;
$$;
drop trigger if exists edu_seats_audit on edu.seats;
create trigger edu_seats_audit after insert or delete on edu.seats for each row execute function edu.audit_seat();

create or replace function edu.plans_json() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'kind', kind, 'seats', seats, 'monthly_price', monthly_price,
    'semester_price', monthly_price * 6, 'year_price', monthly_price * 10, 'features', to_jsonb(edu.expand(features)),
    'docs_limit', docs_limit, 'storage_mb', storage_mb, 'submissions_month', submissions_month) order by sort), '[]'::jsonb)
  from edu.plans where active;
$$;

create or replace function edu.catalog_version() returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce((select v from edu.meta where k = 'catalog'), 1)
$$;

create or replace function edu.like_q(q text) returns text
language sql immutable set search_path = '' as $$
  select '%' || replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_') || '%'
$$;

create or replace function edu.admin_overview() returns jsonb
language sql stable security definer set search_path = '' as $$
  with act as (
    select s.*, p.seats as cap, p.kind from edu.subscriptions s join edu.plans p on p.code = s.plan_code
    where s.starts_at <= now() and s.ends_at > now()
  ),
  sch as (
    select a.school_id, max(a.cap) as cap, (select count(*) from edu.seats t where t.school_id = a.school_id) as used
    from act a where a.school_id is not null group by a.school_id
  ),
  holders as (
    select coalesce(user_id::text, 's:' || school_id::text) h, min(created_at) first_at from edu.subscriptions group by 1
  )
  select jsonb_build_object(
    'orders', coalesce((select jsonb_agg(edu.order_json(o) || jsonb_build_object('email', lower(u.email),
        'plan_name', (select string_agg(p.name || ' · ' || i.months || ' bln' || coalesce(' · ' || s.name, ''), ', ' order by p.sort)
                      from edu.order_items i join edu.plans p on p.code = i.plan_code left join edu.schools s on s.id = i.school_id where i.order_id = o.id))
        order by (o.status = 'submitted') desc, o.created_at desc)
      from (select * from edu.orders where status in ('pending', 'submitted') or created_at > now() - interval '60 days' order by created_at desc limit 100) o
      join auth.users u on u.id = o.user_id), '[]'::jsonb),
    'active', coalesce((select jsonb_object_agg(plan_code, n) from (
      select plan_code, count(distinct coalesce(user_id::text, school_id::text)) n from act group by plan_code) a), '{}'::jsonb),
    'metrics', jsonb_build_object(
      'contracts', (select count(distinct (coalesce(user_id::text, school_id::text), plan_code)) from act),
      'customers', (select count(distinct coalesce(user_id::text, 's:' || school_id::text)) from act),
      'teachers', (select count(distinct x) from (select user_id x from act where user_id is not null
                    union all select t.user_id from edu.seats t join sch on sch.school_id = t.school_id) u),
      'schools', (select count(*) from sch),
      'seats_capacity', coalesce((select sum(cap) from sch), 0),
      'seats_used', coalesce((select sum(least(used, cap)) from sch), 0),
      'seats_left', coalesce((select sum(greatest(cap - used, 0)) from sch), 0),
      'new_customers_30d', (select count(*) from holders where first_at > now() - interval '30 days'),
      'revenue_30d', coalesce((select sum(total_amount) from edu.orders where status = 'paid' and verified_at > now() - interval '30 days'), 0),
      'revenue_month', coalesce((select sum(total_amount) from edu.orders where status = 'paid'
                        and verified_at >= date_trunc('month', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta'), 0),
      'renewals_30d', (select count(*) from edu.subscriptions s where s.created_at > now() - interval '30 days'
                        and exists (select 1 from edu.subscriptions e where e.plan_code = s.plan_code and e.id < s.id
                                    and (e.user_id = s.user_id or e.school_id = s.school_id))),
      'expiring_14d', (select count(*) from (select coalesce(user_id::text, school_id::text) h, plan_code, max(ends_at) en
                        from edu.subscriptions group by 1, 2) z where en > now() and en < now() + interval '14 days'),
      'waiting', (select count(*) from edu.orders where status = 'submitted'),
      'suspended', (select count(*) from edu.accounts where suspended_at is not null)),
    'recent', coalesce((select jsonb_agg(jsonb_build_object('plan', s.plan_code, 'email', lower(u.email), 'school_name', sc.name,
        'starts_at', s.starts_at, 'ends_at', s.ends_at, 'source', case when s.order_id is null then 'grant' else 'order' end, 'note', s.note) order by s.created_at desc)
      from (select * from edu.subscriptions order by created_at desc limit 30) s
      left join auth.users u on u.id = s.user_id left join edu.schools sc on sc.id = s.school_id), '[]'::jsonb),
    'audit', coalesce((select jsonb_agg(jsonb_build_object('at', a.at, 'actor', a.actor, 'action', a.action, 'email', lower(u.email),
        'school_name', sc.name, 'detail', a.detail) order by a.at desc)
      from (select * from edu.audit order by at desc limit 40) a
      left join auth.users u on u.id = a.user_id left join edu.schools sc on sc.id = a.school_id), '[]'::jsonb),
    'version', edu.catalog_version(),
    'plans', (select jsonb_agg(jsonb_build_object('code', code, 'name', name, 'seats', seats, 'kind', kind, 'active', active,
        'monthly_price', monthly_price, 'docs_limit', docs_limit, 'storage_mb', storage_mb, 'submissions_month', submissions_month) order by sort) from edu.plans))
$$;

create or replace function edu.user_detail(p_uid uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'user_id', u.id, 'email', lower(u.email), 'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at,
    'entitlement', edu.entitlement(u.id),
    'account', (select jsonb_build_object('suspended_at', a.suspended_at, 'reason', a.reason, 'actor', a.actor, 'updated_at', a.updated_at)
                from edu.accounts a where a.user_id = u.id),
    'subscriptions', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'plan', s.plan_code, 'name', p.name, 'school_id', s.school_id,
        'school_name', sc.name, 'starts_at', s.starts_at, 'ends_at', s.ends_at, 'source', case when s.order_id is null then 'grant' else 'order' end,
        'actor', s.actor_email, 'note', s.note) order by s.ends_at desc)
      from edu.subscriptions s join edu.plans p on p.code = s.plan_code left join edu.schools sc on sc.id = s.school_id
      where s.user_id = u.id or s.school_id in (select t.school_id from edu.seats t where t.user_id = u.id)), '[]'::jsonb),
    'orders', coalesce((select jsonb_agg(edu.order_json(o) order by o.created_at desc)
      from (select * from edu.orders where user_id = u.id order by created_at desc limit 30) o), '[]'::jsonb),
    'schools', coalesce((select jsonb_agg(jsonb_build_object('school_id', s.id, 'name', s.name, 'owner', s.owner_id = u.id,
        'capacity', edu.school_capacity(s.id),
        'seats', (select jsonb_agg(lower(x.email) order by t.added_at) from edu.seats t join auth.users x on x.id = t.user_id where t.school_id = s.id),
        'invites', (select jsonb_agg(i.email order by i.created_at) from edu.invites i where i.school_id = s.id)) order by s.created_at)
      from edu.schools s where s.owner_id = u.id or s.id in (select t.school_id from edu.seats t where t.user_id = u.id)), '[]'::jsonb),
    'audit', coalesce((select jsonb_agg(jsonb_build_object('at', a.at, 'actor', a.actor, 'action', a.action, 'detail', a.detail) order by a.at desc)
      from (select * from edu.audit where user_id = u.id order by at desc limit 50) a), '[]'::jsonb))
  from auth.users u where u.id = p_uid
$$;

create or replace function edu.need_reason(a jsonb) returns text
language plpgsql immutable set search_path = '' as $$
declare
  r text := btrim(coalesce(a ->> 'reason', a ->> 'note', ''));
begin
  if char_length(r) < 5 then
    raise exception 'Isi alasan minimal 5 karakter.' using errcode = '22023';
  end if;
  return left(r, 300);
end;
$$;

create or replace function public.server_edu(p_actor_email text, p_action text, p_args jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  a jsonb := coalesce(p_args, '{}'::jsonb);
  actor text := lower(btrim(coalesce(p_actor_email, '')));
  o edu.orders;
  pl edu.plans;
  it edu.order_items;
  uid uuid;
  sid uuid;
  en timestamptz;
  why text;
  q text;
  n integer;
  b jsonb;
  af jsonb;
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
    return jsonb_build_object('plans', edu.plans_json(), 'version', edu.catalog_version(), 'sadira_price', sadira.price_per_use());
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
      return jsonb_build_object('ok', true, 'replayed', true, 'users', edu.order_users(o.id));
    end if;
    if o.status not in ('pending', 'submitted', 'expired') then
      raise exception 'Tagihan ini sudah dibatalkan atau ditolak.';
    end if;
    if o.total_amount <> (a ->> 'expected_total')::integer then
      raise exception 'Nominal tidak cocok dengan tagihan.';
    end if;
    update edu.orders set status = 'paid', verified_by_email = actor, verified_at = now(), review_note = nullif(left(a ->> 'note', 300), '') where id = o.id;
    for it in select * from edu.order_items where order_id = o.id order by id loop
      en := edu.add_subscription(case when it.school_id is null then o.user_id end, it.school_id, it.plan_code, it.months, null, o.id, null, actor, nullif(left(a ->> 'note', 300), ''));
    end loop;
    return jsonb_build_object('ok', true, 'ends_at', en, 'users', edu.order_users(o.id));
  elsif p_action = 'payment_reject' then
    update edu.orders set status = 'rejected', verified_by_email = actor, verified_at = now(), review_note = left(a ->> 'note', 300)
    where id = (a ->> 'order_id')::uuid and status in ('pending', 'submitted', 'expired') returning * into o;
    if not found then
      raise exception 'Tagihan tidak ditemukan atau sudah diproses.';
    end if;
    return jsonb_build_object('ok', true, 'users', edu.order_users(o.id));
  elsif p_action in ('grant', 'extend') then
    why := edu.need_reason(a);
    select * into pl from edu.plans where code = a ->> 'plan';
    if not found then
      raise exception 'Paket tidak ditemukan.';
    end if;
    n := (a ->> 'days')::integer;
    if n is null or n not between 1 and 400 then
      raise exception 'Durasi harus 1–400 hari.' using errcode = '22023';
    end if;
    if coalesce(a ->> 'grant_key', '') !~ '^[A-Za-z0-9-]{16,64}$' then
      raise exception 'Kunci permintaan tidak valid.' using errcode = '22023';
    end if;
    sid := nullif(a ->> 'school_id', '')::uuid;
    if sid is not null then
      if pl.seats = 1 or not exists (select 1 from edu.schools where id = sid) then
        raise exception 'Perpanjangan sekolah butuh paket sekolah dan sekolah yang terdaftar.';
      end if;
    else
      if pl.seats > 1 then
        raise exception 'Pemberian langsung ke guru hanya untuk paket satu guru.';
      end if;
      uid := nullif(a ->> 'user_id', '')::uuid;
      if uid is null then
        select id into uid from auth.users where lower(email) = lower(a ->> 'email') limit 1;
      end if;
      if uid is null or not exists (select 1 from auth.users where id = uid) then
        raise exception 'Akun dengan email itu belum terdaftar. Minta guru masuk sekali dulu.';
      end if;
    end if;
    if exists (select 1 from edu.subscriptions where grant_key = a ->> 'grant_key') then
      return jsonb_build_object('ok', true, 'replayed', true, 'users', edu.affected_users(uid, sid));
    end if;
    en := edu.add_subscription(uid, sid, pl.code, null, n, null, a ->> 'grant_key', actor, why);
    insert into edu.audit (actor, action, user_id, school_id, order_id, detail)
    values (actor, p_action, uid, sid, nullif(a ->> 'order_id', '')::uuid,
      jsonb_build_object('plan', pl.code, 'days', n, 'reason', why, 'ends_at', en));
    return jsonb_build_object('ok', true, 'ends_at', en, 'users', edu.affected_users(uid, sid));
  elsif p_action = 'revoke' then
    why := edu.need_reason(a);
    uid := nullif(a ->> 'user_id', '')::uuid;
    sid := nullif(a ->> 'school_id', '')::uuid;
    if num_nonnulls(uid, sid) <> 1 then
      raise exception 'Pilih satu guru atau satu sekolah.' using errcode = '22023';
    end if;
    update edu.subscriptions set starts_at = least(starts_at, now() - interval '1 second'), ends_at = now(),
      note = left(coalesce(note || ' · ', '') || 'dicabut: ' || why, 300)
    where ends_at > now() and (user_id = uid or school_id = sid)
      and (nullif(a ->> 'plan', '') is null or plan_code = a ->> 'plan');
    get diagnostics n = row_count;
    insert into edu.audit (actor, action, user_id, school_id, detail)
    values (actor, 'revoke', uid, sid, jsonb_build_object('plan', nullif(a ->> 'plan', ''), 'rows', n, 'reason', why));
    return jsonb_build_object('ok', true, 'revoked', n, 'users', edu.affected_users(uid, sid));
  elsif p_action in ('suspend', 'unsuspend') then
    why := edu.need_reason(a);
    uid := (a ->> 'user_id')::uuid;
    if not exists (select 1 from auth.users where id = uid) then
      raise exception 'Akun tidak ditemukan.';
    end if;
    insert into edu.accounts (user_id, suspended_at, reason, actor, updated_at)
    values (uid, case when p_action = 'suspend' then now() end, why, actor, now())
    on conflict (user_id) do update set suspended_at = case when p_action = 'suspend' then coalesce(edu.accounts.suspended_at, now()) end,
      reason = excluded.reason, actor = excluded.actor, updated_at = now();
    insert into edu.audit (actor, action, user_id, detail) values (actor, p_action, uid, jsonb_build_object('reason', why));
    return jsonb_build_object('ok', true, 'users', jsonb_build_array(uid));
  elsif p_action = 'user_search' then
    q := btrim(coalesce(a ->> 'q', ''));
    if char_length(q) not between 2 and 100 then
      raise exception 'Ketik minimal 2 karakter.' using errcode = '22023';
    end if;
    return coalesce((select jsonb_agg(jsonb_build_object('user_id', x.id, 'email', lower(x.email), 'created_at', x.created_at,
        'status', e ->> 'status', 'plan_name', e ->> 'plan_name', 'valid_until', e ->> 'valid_until', 'suspended', coalesce((e ->> 'suspended')::boolean, false),
        'schools', (select jsonb_agg(s.name order by s.name) from edu.schools s where s.owner_id = x.id or s.id in (select t.school_id from edu.seats t where t.user_id = x.id)))
        order by x.email)
      from (select u.id, u.email, u.created_at, edu.entitlement(u.id) e from auth.users u
            where lower(u.email) like lower(edu.like_q(q))
               or u.id in (select s.owner_id from edu.schools s where s.name ilike edu.like_q(q)
                           union select t.user_id from edu.seats t join edu.schools s on s.id = t.school_id where s.name ilike edu.like_q(q))
            order by u.email limit 25) x), '[]'::jsonb);
  elsif p_action = 'user_detail' then
    b := edu.user_detail((a ->> 'user_id')::uuid);
    if b is null then
      raise exception 'Akun tidak ditemukan.';
    end if;
    return b;
  elsif p_action = 'customers_export' then
    return coalesce((select jsonb_agg(jsonb_build_object('email', lower(u.email), 'status', e ->> 'status', 'plan_name', e ->> 'plan_name',
        'valid_until', e ->> 'valid_until', 'provisional', e ->> 'provisional', 'suspended', coalesce(e ->> 'suspended', 'false'),
        'schools', (select string_agg(s.name, '; ' order by s.name) from edu.schools s where s.owner_id = u.id or s.id in (select t.school_id from edu.seats t where t.user_id = u.id)),
        'paid_total', (select coalesce(sum(total_amount), 0) from edu.orders where user_id = u.id and status = 'paid'),
        'created_at', u.created_at) order by u.email)
      from (select u.*, edu.entitlement(u.id) e from auth.users u
            where u.id in (select user_id from edu.subscriptions where user_id is not null union select user_id from edu.seats
                           union select user_id from edu.orders)
            limit 5000) u), '[]'::jsonb);
  elsif p_action = 'plan_update' then
    select * into pl from edu.plans where code = a ->> 'code' for update;
    if not found then
      raise exception 'Paket tidak ditemukan.';
    end if;
    if (a ->> 'expected_price')::integer is distinct from pl.monthly_price then
      raise exception 'Harga sudah diubah admin lain. Muat ulang lalu ulangi.';
    end if;
    b := jsonb_build_object('name', pl.name, 'monthly_price', pl.monthly_price, 'active', pl.active, 'docs_limit', pl.docs_limit,
      'storage_mb', pl.storage_mb, 'submissions_month', pl.submissions_month);
    af := b || jsonb_strip_nulls(jsonb_build_object(
      'name', nullif(btrim(coalesce(a ->> 'name', '')), ''),
      'monthly_price', (a ->> 'monthly_price')::integer, 'active', (a ->> 'active')::boolean,
      'docs_limit', (a ->> 'docs_limit')::integer, 'storage_mb', (a ->> 'storage_mb')::integer,
      'submissions_month', (a ->> 'submissions_month')::integer));
    if char_length(af ->> 'name') not between 3 and 60 or (af ->> 'monthly_price')::integer not between 1000 and 100000000
       or (af ->> 'docs_limit')::integer not between 0 and 1000 or (af ->> 'storage_mb')::integer not between 0 and 20480
       or (af ->> 'submissions_month')::integer not between 0 and 100000 then
      raise exception 'Nilai paket di luar batas yang diizinkan.' using errcode = '22023';
    end if;
    if af = b then
      return jsonb_build_object('ok', true, 'changed', false, 'version', edu.catalog_version());
    end if;
    perform edu.need_reason(a);
    update edu.plans set name = af ->> 'name', monthly_price = (af ->> 'monthly_price')::integer, active = (af ->> 'active')::boolean,
      docs_limit = (af ->> 'docs_limit')::integer, storage_mb = (af ->> 'storage_mb')::integer,
      submissions_month = (af ->> 'submissions_month')::integer
    where code = pl.code;
    insert into edu.price_log (actor, plan_code, before, after) values (actor, pl.code, b, af);
    insert into edu.audit (actor, action, detail) values (actor, 'plan_update', jsonb_build_object('plan', pl.code, 'before', b, 'after', af, 'reason', edu.need_reason(a)));
    update edu.meta set v = v + 1 where k = 'catalog';
    return jsonb_build_object('ok', true, 'changed', true, 'version', edu.catalog_version());
  elsif p_action = 'ended_users' then
    return coalesce((select jsonb_agg(u) from (
      select u from (
        select user_id u from edu.subscriptions where user_id is not null
        union select t.user_id from edu.seats t
      ) c
      where edu.entitlement(u) ->> 'status' = 'none'
        and edu.last_end(c.u) between now() - interval '150 days' and now() - interval '120 days'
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
    raise exception 'Versi Free Hadir maksimal 2 kelas. Tambah kelas tanpa batas dengan Lisensi PRO Hadir atau Paket PRO Terintegrasi (Guru Complete atau Sekolah) di halaman Akun.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on all functions in schema edu from public, anon, authenticated;
revoke all on function public.server_edu(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_edu(text, text, jsonb) to service_role;
