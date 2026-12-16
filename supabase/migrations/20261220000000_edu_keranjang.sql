alter table edu.plans add column if not exists kind text not null default 'bundle';
alter table edu.plans drop constraint if exists plans_kind_check;
alter table edu.plans add constraint plans_kind_check check (kind in ('bundle', 'app'));

insert into edu.plans (code, name, seats, monthly_price, features, docs_limit, storage_mb, submissions_month, sort, kind) values
  ('lesson', 'Lesson Planner', 1, 50000, array['lesson-planner'], 30, 1024, 0, 11, 'app'),
  ('quiz', 'Quiz Studio', 1, 50000, array['quiz-studio'], 30, 1024, 300, 12, 'app'),
  ('worksheet', 'Worksheet Studio', 1, 50000, array['worksheet-studio'], 30, 1024, 300, 13, 'app'),
  ('assess', 'Assessment Studio', 1, 50000, array['assessment-studio'], 30, 1024, 0, 14, 'app'),
  ('media', 'Learning Media Studio', 1, 50000, array['learning-media-studio'], 30, 1024, 0, 15, 'app'),
  ('hadir', 'Hadir', 1, 50000, array['hadir'], 0, 0, 0, 16, 'app')
on conflict (code) do nothing;

alter table edu.orders alter column plan_code drop not null;
alter table edu.orders alter column period drop not null;
alter table edu.orders alter column months drop not null;

create table if not exists edu.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references edu.orders (id) on delete cascade,
  plan_code text not null references edu.plans (code),
  period text not null check (period in ('month', 'semester', 'year')),
  months integer not null check (months in (1, 6, 12)),
  amount integer not null check (amount > 0),
  school_id uuid references edu.schools (id) on delete set null,
  unique (order_id, plan_code)
);
create index if not exists edu_order_items_order_idx on edu.order_items (order_id);
alter table edu.order_items enable row level security;
revoke all on edu.order_items from public, anon, authenticated;

insert into edu.order_items (order_id, plan_code, period, months, amount, school_id)
select o.id, o.plan_code, o.period, o.months, o.base_amount, o.school_id
from edu.orders o
where o.plan_code is not null and not exists (select 1 from edu.order_items i where i.order_id = o.id);

create or replace function edu.expand(f text[]) returns text[]
language sql immutable set search_path = '' as $$
  select array(select distinct x from unnest(
    f || case when 'studio' = any (f) then array['lesson-planner', 'quiz-studio', 'worksheet-studio', 'assessment-studio', 'learning-media-studio'] else '{}'::text[] end) x
    order by x)
$$;

create or replace function edu.entitlement(p_uid uuid) returns jsonb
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

create or replace function edu.plans_json() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'kind', kind, 'seats', seats, 'monthly_price', monthly_price,
    'semester_price', monthly_price * 6, 'year_price', monthly_price * 10, 'features', to_jsonb(edu.expand(features)),
    'docs_limit', docs_limit, 'storage_mb', storage_mb, 'submissions_month', submissions_month) order by sort), '[]'::jsonb)
  from edu.plans where active;
$$;

create or replace function edu.order_json(o edu.orders) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'order_id', o.id, 'reference', o.reference,
    'items', coalesce((select jsonb_agg(jsonb_build_object('plan', i.plan_code, 'name', p.name, 'period', i.period, 'months', i.months,
               'amount', i.amount, 'school_id', i.school_id, 'school_name', s.name) order by p.sort)
             from edu.order_items i join edu.plans p on p.code = i.plan_code left join edu.schools s on s.id = i.school_id
             where i.order_id = o.id), '[]'::jsonb),
    'base_amount', o.base_amount, 'unique_code', o.unique_code, 'total_amount', o.total_amount,
    'status', o.status, 'sender_name', o.sender_name, 'transfer_date', o.transfer_date, 'submitted_at', o.submitted_at,
    'verified_at', o.verified_at, 'review_note', o.review_note, 'created_at', o.created_at, 'expires_at', o.expires_at)
$$;

drop function if exists public.edu_order_create(text, text, uuid, text, text);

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
    if per is null or per not in ('month', 'semester', 'year') then
      raise exception 'Pilih periode 1, 6, atau 12 bulan untuk %.', pl.name;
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
      'months', case per when 'month' then 1 when 'semester' then 6 else 12 end,
      'amount', pl.monthly_price * case per when 'month' then 1 when 'semester' then 6 else 10 end, 'school_id', sid);
    base := base + pl.monthly_price * case per when 'month' then 1 when 'semester' then 6 else 10 end;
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
  if o.status <> 'pending' then
    raise exception 'Tagihan yang sudah dikonfirmasi transfernya tidak bisa dibatalkan. Admin akan memverifikasinya.';
  end if;
  update edu.orders set status = 'cancelled' where id = o.id returning * into o;
  return edu.order_json(o);
end;
$$;

create or replace function edu.order_users(p_order uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(distinct x), '[]'::jsonb) from (
    select o.user_id as x from edu.orders o where o.id = p_order
    union all
    select t.user_id from edu.order_items i join edu.seats t on t.school_id = i.school_id where i.order_id = p_order
  ) u where x is not null
$$;

create or replace function edu.admin_overview() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'orders', coalesce((select jsonb_agg(edu.order_json(o) || jsonb_build_object('email', lower(u.email),
        'plan_name', (select string_agg(p.name || ' · ' || i.months || ' bln' || coalesce(' · ' || s.name, ''), ', ' order by p.sort)
                      from edu.order_items i join edu.plans p on p.code = i.plan_code left join edu.schools s on s.id = i.school_id where i.order_id = o.id))
        order by (o.status = 'submitted') desc, o.created_at desc)
      from (select * from edu.orders where status in ('pending', 'submitted') or created_at > now() - interval '60 days' order by created_at desc limit 100) o
      join auth.users u on u.id = o.user_id), '[]'::jsonb),
    'active', coalesce((select jsonb_object_agg(plan_code, n) from (
      select plan_code, count(*) n from edu.subscriptions where starts_at <= now() and ends_at > now() group by plan_code) a), '{}'::jsonb),
    'recent', coalesce((select jsonb_agg(jsonb_build_object('plan', s.plan_code, 'email', lower(u.email), 'school_name', sc.name,
        'starts_at', s.starts_at, 'ends_at', s.ends_at, 'source', case when s.order_id is null then 'grant' else 'order' end, 'note', s.note) order by s.created_at desc)
      from (select * from edu.subscriptions order by created_at desc limit 30) s
      left join auth.users u on u.id = s.user_id left join edu.schools sc on sc.id = s.school_id), '[]'::jsonb),
    'plans', (select jsonb_agg(jsonb_build_object('code', code, 'name', name, 'seats', seats, 'kind', kind) order by sort) from edu.plans where active))
$$;

alter table edu.subscriptions drop constraint if exists subscriptions_order_id_key;
create unique index if not exists edu_subs_order_plan_idx on edu.subscriptions (order_id, plan_code) where order_id is not null;

create or replace function public.server_edu(p_actor_email text, p_action text, p_args jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  a jsonb := coalesce(p_args, '{}'::jsonb);
  actor text := lower(btrim(coalesce(p_actor_email, '')));
  o edu.orders;
  pl edu.plans;
  it edu.order_items;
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
    raise exception 'Hadir gratis maksimal 2 kelas. Tambah kelas tanpa batas dengan paket Hadir, PRO Guru Complete, atau paket Sekolah di halaman Akun.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on all functions in schema edu from public, anon, authenticated;
revoke all on function public.edu_checkout(jsonb, text) from public, anon;
grant execute on function public.edu_checkout(jsonb, text) to authenticated;
