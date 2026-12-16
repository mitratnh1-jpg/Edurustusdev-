create index if not exists edu_orders_paid_idx on edu.orders (verified_at) where status = 'paid';

create or replace function edu.reports() returns jsonb
language sql stable security definer set search_path = '' as $$
  with months as (
    select to_char(m, 'YYYY-MM') as ym, (m at time zone 'Asia/Jakarta') as s, ((m + interval '1 month') at time zone 'Asia/Jakarta') as e
    from generate_series(date_trunc('month', now() at time zone 'Asia/Jakarta') - interval '11 months',
                         date_trunc('month', now() at time zone 'Asia/Jakarta'), interval '1 month') m
  ),
  subs as (
    select coalesce(user_id::text, 's:' || school_id::text) as h, plan_code, starts_at, ends_at from edu.subscriptions
  ),
  holders as (
    select h, min(starts_at) as first_at, max(ends_at) as last_end from subs group by h
  ),
  paid as (
    select total_amount, verified_at from edu.orders where status = 'paid'
  ),
  mrr as (
    select s.plan_code, sum(i.amount::numeric / greatest(i.months, 1)) as v, count(*) as n
    from edu.subscriptions s join edu.order_items i on i.order_id = s.order_id and i.plan_code = s.plan_code
    where s.starts_at <= now() and s.ends_at > now() group by s.plan_code
  )
  select jsonb_build_object(
    'months', (select jsonb_agg(jsonb_build_object(
        'month', m.ym,
        'revenue', (select coalesce(sum(total_amount), 0) from paid where verified_at >= m.s and verified_at < m.e),
        'orders', (select count(*) from paid where verified_at >= m.s and verified_at < m.e),
        'new', (select count(*) from holders where first_at >= m.s and first_at < m.e),
        'active_start', (select count(distinct h) from subs where starts_at <= m.s and ends_at > m.s),
        'active_end', (select count(distinct h) from subs where starts_at <= least(m.e, now()) and ends_at > least(m.e, now())),
        'churned', (select count(*) from holders where last_end >= m.s and last_end < least(m.e, now()))
      ) order by m.ym) from months m),
    'by_plan', coalesce((select jsonb_agg(jsonb_build_object('plan', p.code, 'name', p.name, 'kind', p.kind, 'seats', p.seats, 'monthly_price', p.monthly_price,
        'revenue_12m', coalesce((select sum(i.amount) from edu.order_items i join edu.orders o on o.id = i.order_id
                                 where i.plan_code = p.code and o.status = 'paid' and o.verified_at > now() - interval '12 months'), 0),
        'active', (select count(distinct h) from subs where plan_code = p.code and starts_at <= now() and ends_at > now()),
        'mrr', coalesce((select round(v) from mrr where mrr.plan_code = p.code), 0),
        'seats_used_avg', (select round(avg(x.n), 1) from (
            select (select count(*) from edu.seats t where t.school_id = s.school_id) as n
            from edu.subscriptions s where s.plan_code = p.code and s.school_id is not null and s.starts_at <= now() and s.ends_at > now()
            group by s.school_id) x)
      ) order by p.sort) from edu.plans p), '[]'::jsonb),
    'mrr', coalesce((select round(sum(v)) from mrr), 0),
    'paying', (select count(distinct coalesce(user_id::text, 's:' || school_id::text)) from edu.subscriptions where order_id is not null and starts_at <= now() and ends_at > now()),
    'generated_at', now())
$$;

create or replace function public.server_edu_report(p_actor_email text, p_action text, p_args jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Akses server ditolak.' using errcode = '42501';
  end if;
  if char_length(coalesce(p_actor_email, '')) > 200 or coalesce(p_actor_email, '') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Identitas admin tidak valid.' using errcode = '22023';
  end if;
  if p_action = 'reports' then
    return edu.reports();
  elsif p_action = 'integrity' then
    return edu.integrity();
  end if;
  raise exception 'Aksi tidak dikenal.' using errcode = '22023';
end;
$$;

create or replace function edu.integrity() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'counts', jsonb_build_object(
      'plans', (select count(*) from edu.plans), 'orders', (select count(*) from edu.orders), 'order_items', (select count(*) from edu.order_items),
      'subscriptions', (select count(*) from edu.subscriptions), 'schools', (select count(*) from edu.schools), 'seats', (select count(*) from edu.seats),
      'audit', (select count(*) from edu.audit), 'users', (select count(*) from auth.users)),
    'paid_without_subscription', (select count(*) from edu.orders o where o.status = 'paid'
        and exists (select 1 from edu.order_items i where i.order_id = o.id)
        and not exists (select 1 from edu.subscriptions s where s.order_id = o.id)),
    'items_total_mismatch', (select count(*) from edu.orders o where exists (select 1 from edu.order_items i where i.order_id = o.id)
        and o.base_amount <> (select sum(amount) from edu.order_items i where i.order_id = o.id)),
    'total_mismatch', (select count(*) from edu.orders where total_amount <> base_amount + unique_code),
    'open_duplicate_totals', (select count(*) from (select total_amount from edu.orders where status in ('pending', 'submitted') group by 1 having count(*) > 1) d),
    'seats_over_capacity', (select count(*) from edu.schools s where (select count(*) from edu.seats t where t.school_id = s.id) > edu.school_capacity(s.id)
        and exists (select 1 from edu.subscriptions x where x.school_id = s.id and x.ends_at > now())),
    'subs_bad_range', (select count(*) from edu.subscriptions where ends_at <= starts_at),
    'catalog_version', edu.catalog_version(),
    'checked_at', now())
$$;

revoke all on all functions in schema edu from public, anon, authenticated;
revoke all on function public.server_edu_report(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_edu_report(text, text, jsonb) to service_role;
