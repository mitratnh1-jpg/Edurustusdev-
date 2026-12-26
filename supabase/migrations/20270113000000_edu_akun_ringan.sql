create or replace function edu.my_email() returns text
language plpgsql stable security definer set search_path = '' as $$
begin
  return (
    select lower(email) from auth.users where id = auth.uid()
  );
end;
$$;
revoke all on function edu.my_email() from public, anon, authenticated;

create or replace function edu.klaim_gagal(p_uid uuid, p_kecuali uuid) returns integer
language plpgsql stable security definer set search_path = '' as $$
begin
  return (
    select count(*)::integer from edu.orders x
    where x.user_id = p_uid and x.id is distinct from p_kecuali and x.submitted_at is not null
      and x.status in ('expired', 'rejected', 'cancelled')
      and not exists (select 1 from edu.orders y where y.user_id = p_uid and y.status = 'paid' and y.verified_at >= x.submitted_at)
  );
end;
$$;
revoke all on function edu.klaim_gagal(uuid, uuid) from public, anon, authenticated;

create or replace function edu.sementara_habis(p_uid uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  return (
    select edu.klaim_gagal(p_uid, null) > 0
  );
end;
$$;
revoke all on function edu.sementara_habis(uuid) from public, anon, authenticated;

create or replace function edu.diskon_tahun(p_uid uuid) returns integer
language plpgsql stable security definer set search_path = '' as $$
begin
  return (
    select case
      when p_uid is not null and coalesce((select v from edu.meta where k = 'tahun_diskon_sekali'), 1) = 1
        and exists (select 1 from edu.orders o join edu.order_items i on i.order_id = o.id
                    where o.user_id = p_uid and i.discount > 0 and o.status in ('pending', 'submitted', 'paid')) then 0
      else least(greatest(coalesce((select v from edu.meta where k = 'tahun_diskon_bulan'), 1), 0), 6) end
  );
end;
$$;
revoke all on function edu.diskon_tahun(uuid) from public, anon, authenticated;

create or replace function edu.students_used(p_uid uuid) returns integer
language plpgsql stable security definer set search_path = '' as $$
begin
  return (
    select coalesce((select used from edu.student_quota where user_id = p_uid),
                    (select count(*)::integer from public.students where user_id = p_uid))
  );
end;
$$;
revoke all on function edu.students_used(uuid) from public, anon, authenticated;

create or replace function edu.trial_activity(p_uid uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  return (
    select jsonb_build_object(
      'classes', (select count(*) from public.classes where user_id = p_uid),
      'attendance_sessions', (select count(*) from public.attendance_sessions where user_id = p_uid and created_at >= edu.month_start()),
      'journals', (select count(*) from public.journals where user_id = p_uid and created_at >= edu.month_start()),
      'finances', (select count(*) from public.finances where user_id = p_uid and created_at >= edu.month_start()))
  );
end;
$$;
revoke all on function edu.trial_activity(uuid) from public, anon, authenticated;

create or replace function edu.ent_base(p_uid uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  return (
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
        and not edu.sementara_habis(p_uid)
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
  );
end;
$$;
revoke all on function edu.ent_base(uuid) from public, anon, authenticated;

create or replace function edu.plans_json() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  bonus integer := edu.diskon_tahun(null);
  sekali boolean := coalesce((select m.v from edu.meta m where m.k = 'tahun_diskon_sekali'), 1) = 1;
begin
  return (
    select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'kind', kind, 'seats', seats, 'monthly_price', monthly_price,
      'quarter_price', monthly_price * 3, 'semester_price', monthly_price * 6, 'year_price', monthly_price * 12,
      'year_first_price', monthly_price * (12 - bonus), 'year_discount_months', bonus, 'year_discount_once', sekali,
      'features', to_jsonb(edu.expand(features)), 'docs_limit', docs_limit, 'storage_mb', storage_mb,
      'submissions_month', submissions_month, 'students_cap', students_cap) order by sort), '[]'::jsonb)
    from edu.plans where active
  );
end;
$$;
revoke all on function edu.plans_json() from public, anon, authenticated;

do $$
begin
  if exists (
    select 1 from pg_catalog.pg_index i
    where i.indrelid = 'public.attendance_records'::regclass and i.indisunique and i.indisvalid and i.indpred is null and i.indnatts = 2
      and (select a.attname from pg_catalog.pg_attribute a where a.attrelid = i.indrelid and a.attnum = i.indkey[0]) = 'session_id'
  ) then
    drop index if exists public.idx_att_records_session;
  end if;
end;
$$;
