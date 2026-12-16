update edu.plans set monthly_price = greatest(1000, round(monthly_price / 1000.0)::integer * 1000) where monthly_price % 1000 <> 0;
alter table edu.plans drop constraint if exists plans_price_1000;
alter table edu.plans add constraint plans_price_1000 check (monthly_price >= 1000 and monthly_price % 1000 = 0);

alter table edu.order_items drop constraint if exists order_items_period_check;
alter table edu.order_items add constraint order_items_period_check check (period in ('month', 'quarter', 'semester', 'year'));
alter table edu.order_items drop constraint if exists order_items_months_check;
alter table edu.order_items add constraint order_items_months_check check (months in (1, 3, 6, 12));

do $$
declare r record;
begin
  for r in select code, monthly_price, submissions_month from edu.plans loop
    if r.code = 'hadir' and r.monthly_price = 50000 then
      update edu.plans set monthly_price = 25000 where code = r.code;
      insert into edu.price_log (actor, plan_code, before, after)
      values ('migrasi', r.code, jsonb_build_object('monthly_price', r.monthly_price), jsonb_build_object('monthly_price', 25000));
      update edu.meta set v = v + 1 where k = 'catalog';
    end if;
    if r.submissions_month in (300, 600) then
      update edu.plans set submissions_month = r.submissions_month * 4 where code = r.code;
      insert into edu.price_log (actor, plan_code, before, after)
      values ('migrasi', r.code, jsonb_build_object('submissions_month', r.submissions_month), jsonb_build_object('submissions_month', r.submissions_month * 4));
      update edu.meta set v = v + 1 where k = 'catalog';
    end if;
  end loop;
end;
$$;

create or replace function edu.plans_json() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'kind', kind, 'seats', seats, 'monthly_price', monthly_price,
    'quarter_price', monthly_price * 3, 'semester_price', monthly_price * 6, 'year_price', monthly_price * 10, 'features', to_jsonb(edu.expand(features)),
    'docs_limit', docs_limit, 'storage_mb', storage_mb, 'submissions_month', submissions_month) order by sort), '[]'::jsonb)
  from edu.plans where active;
$$;

create or replace function edu.expire_orders() returns void
language sql volatile security definer set search_path = '' as $$
  update edu.orders set status = 'expired'
  where (status = 'pending' and expires_at <= now())
     or (status = 'submitted' and submitted_at <= now() - interval '14 days')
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
    select i.plan_code, o.submitted_at + interval '7 days', true
    from edu.orders o join edu.order_items i on i.order_id = o.id
    where o.user_id = p_uid and o.status = 'submitted'
      and (select min(x.submitted_at) from edu.orders x where x.user_id = p_uid and x.status = 'submitted') > now() - interval '7 days'
      and not exists (select 1 from edu.orders x where x.user_id = p_uid and x.status in ('rejected', 'cancelled')
                      and x.submitted_at is not null and x.submitted_at > now() - interval '60 days')
  ),
  per as (
    select s.plan_code, max(s.ends_at) as ends_at, bool_and(s.provisional) as provisional
    from src s where s.ends_at > now() - interval '30 days' group by s.plan_code
  ),
  live as (
    select p.code, p.name, p.kind, p.features, p.sort,
      case when per.provisional then least(p.docs_limit, 5) else p.docs_limit end as docs_limit,
      case when per.provisional then least(p.storage_mb, 100) else p.storage_mb end as storage_mb,
      case when per.provisional then least(p.submissions_month, 100) else p.submissions_month end as submissions_month,
      per.ends_at, per.provisional, per.ends_at > now() as is_on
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
      'amount', pl.monthly_price * case per when 'quarter' then 3 when 'semester' then 6 else 10 end, 'school_id', sid);
    base := base + pl.monthly_price * case per when 'quarter' then 3 when 'semester' then 6 else 10 end;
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
    return edu.admin_overview() || jsonb_build_object('stale', coalesce((select jsonb_agg(edu.order_json(so) || jsonb_build_object('email', lower(u.email),
        'plan_name', (select string_agg(p.name || ' · ' || i.months || ' bln' || coalesce(' · ' || sc.name, ''), ', ' order by p.sort)
                      from edu.order_items i join edu.plans p on p.code = i.plan_code left join edu.schools sc on sc.id = i.school_id where i.order_id = so.id))
        order by so.submitted_at)
      from (select * from edu.orders where submitted_at is not null
              and ((status = 'submitted' and submitted_at < now() - interval '3 days')
                or (status = 'expired' and submitted_at > now() - interval '60 days'))
            order by submitted_at limit 50) so
      join auth.users u on u.id = so.user_id), '[]'::jsonb));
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
    if (af ->> 'monthly_price')::integer % 1000 <> 0 then
      raise exception 'Harga harus kelipatan Rp1.000 agar kode unik transfer tidak bertabrakan.' using errcode = '22023';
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
  elsif p_action = 'purge_check' then
    if jsonb_typeof(a -> 'user_ids') <> 'array' or jsonb_array_length(a -> 'user_ids') > 500 then
      raise exception 'Daftar akun tidak valid.' using errcode = '22023';
    end if;
    return coalesce((select jsonb_agg(x.id) from (
      select c.id from (select distinct v::uuid as id from jsonb_array_elements_text(a -> 'user_ids') v
                        where v ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') c
      left join auth.users u on u.id = c.id
      where u.id is null
         or (edu.entitlement(c.id) ->> 'status' = 'none'
             and greatest(edu.last_end(c.id),
                          (select max(po.submitted_at) + interval '7 days' from edu.orders po where po.user_id = c.id),
                          (select max(po.created_at) from edu.orders po where po.user_id = c.id),
                          u.created_at) < now() - interval '120 days')) x), '[]'::jsonb);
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

revoke all on all functions in schema edu from public, anon, authenticated;
revoke all on function public.edu_checkout(jsonb, text) from public, anon;
grant execute on function public.edu_checkout(jsonb, text) to authenticated;
revoke all on function public.server_edu(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_edu(text, text, jsonb) to service_role;
