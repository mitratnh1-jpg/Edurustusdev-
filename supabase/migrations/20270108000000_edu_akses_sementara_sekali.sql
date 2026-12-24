create or replace function edu.klaim_gagal(p_uid uuid, p_kecuali uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from edu.orders x
  where x.user_id = p_uid and x.id is distinct from p_kecuali and x.submitted_at is not null
    and x.status in ('expired', 'rejected', 'cancelled')
    and not exists (select 1 from edu.orders y where y.user_id = p_uid and y.status = 'paid' and y.verified_at >= x.submitted_at)
$$;
revoke all on function edu.klaim_gagal(uuid, uuid) from public, anon, authenticated;

create or replace function edu.sementara_habis(p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select edu.klaim_gagal(p_uid, null) > 0
$$;
revoke all on function edu.sementara_habis(uuid) from public, anon, authenticated;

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
$$;
revoke all on function edu.ent_base(uuid) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION edu.order_json(o edu.orders)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'order_id', o.id, 'reference', o.reference,
    'items', coalesce((select jsonb_agg(jsonb_build_object('plan', i.plan_code, 'name', p.name, 'period', i.period, 'months', i.months,
               'amount', i.amount, 'discount', i.discount, 'school_id', i.school_id, 'school_name', s.name) order by p.sort)
             from edu.order_items i join edu.plans p on p.code = i.plan_code left join edu.schools s on s.id = i.school_id
             where i.order_id = o.id), '[]'::jsonb),
    'base_amount', o.base_amount, 'unique_code', o.unique_code, 'total_amount', o.total_amount,
    'status', o.status, 'sender_name', o.sender_name, 'transfer_date', o.transfer_date, 'submitted_at', o.submitted_at,
    'klaim_lama', edu.klaim_gagal(o.user_id, o.id), 'verified_at', o.verified_at, 'review_note', o.review_note, 'created_at', o.created_at, 'expires_at', o.expires_at)
$function$;
revoke all on function edu.order_json(edu.orders) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.edu_me()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    'year_discount_months', edu.diskon_tahun(uid),
    'sementara_habis', edu.sementara_habis(uid),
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
$function$;
revoke all on function public.edu_me() from public, anon;
grant execute on function public.edu_me() to authenticated;

create or replace function public.hadir_waktu_server() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.created_at := now();
  else
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;
revoke all on function public.hadir_waktu_server() from public, anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['attendance_sessions', 'journals', 'finances'] loop
    execute format('drop trigger if exists hadir_aa_waktu_server on public.%I', t);
    execute format('create trigger hadir_aa_waktu_server before insert or update on public.%I for each row execute function public.hadir_waktu_server()', t);
  end loop;
end;
$$;

notify pgrst, 'reload schema';
