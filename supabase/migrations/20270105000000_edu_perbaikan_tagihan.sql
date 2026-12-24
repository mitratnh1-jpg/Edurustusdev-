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
revoke all on function edu.order_json(edu.orders) from public, anon, authenticated;

drop function if exists public.edu_order_create(text, text, uuid, text, text);

create or replace function edu.plans_json() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'kind', kind, 'seats', seats, 'monthly_price', monthly_price,
    'quarter_price', monthly_price * 3, 'semester_price', monthly_price * 6, 'year_price', coalesce(year_price, monthly_price * 10), 'features', to_jsonb(edu.expand(features)),
    'docs_limit', docs_limit, 'storage_mb', storage_mb, 'submissions_month', submissions_month, 'students_cap', students_cap) order by sort), '[]'::jsonb)
  from edu.plans where active;
$$;
revoke all on function edu.plans_json() from public, anon, authenticated;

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
      raise exception 'Paket Anda mencakup maksimal % murid terdaftar. Hapus murid yang sudah tidak aktif, atau tambahkan Lisensi Hadir di halaman Akun untuk murid tanpa batas.', cap using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

do $$
declare r record;
begin
  for r in select c.oid::regclass as t from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') and pg_catalog.pg_get_userbyid(c.relowner) = current_user
  loop
    execute format('revoke truncate, references, trigger on table %s from anon, authenticated', r.t);
  end loop;
end $$;

notify pgrst, 'reload schema';
