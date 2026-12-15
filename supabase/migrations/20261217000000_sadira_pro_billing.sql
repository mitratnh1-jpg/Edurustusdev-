create table sadira.payment_orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^SDR-[A-Z0-9]{6}$'),
  school_id uuid not null references sadira.schools (id) on delete cascade,
  requested_by uuid references sadira.profiles (user_id) on delete set null,
  idempotency_key text not null check (idempotency_key ~ '^[A-Za-z0-9-]{16,64}$'),
  quantity integer not null check (quantity between 1 and 20),
  unit_price integer not null check (unit_price > 0),
  unique_code integer not null check (unique_code between 1 and 999),
  total_amount integer not null check (total_amount = quantity * unit_price + unique_code),
  status text not null default 'pending' check (status in ('pending', 'submitted', 'paid', 'rejected', 'cancelled', 'expired')),
  sender_name text check (sender_name is null or char_length(sender_name) <= 80),
  transfer_date date,
  submitted_at timestamptz,
  verified_by_email text,
  verified_at timestamptz,
  review_note text check (review_note is null or char_length(review_note) <= 300),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  unique (requested_by, idempotency_key)
);
create unique index payment_orders_open_amount_idx on sadira.payment_orders (total_amount) where status in ('pending', 'submitted');
create index payment_orders_school_idx on sadira.payment_orders (school_id, created_at desc);
create index payment_orders_status_idx on sadira.payment_orders (status, created_at);

create table sadira.credit_ledger (
  id bigint generated always as identity primary key,
  school_id uuid not null references sadira.schools (id) on delete cascade,
  delta integer not null check (delta <> 0),
  kind text not null check (kind in ('purchase', 'use', 'grant')),
  order_id uuid unique references sadira.payment_orders (id),
  session_id uuid unique,
  grant_key text unique check (grant_key is null or grant_key ~ '^[A-Za-z0-9-]{16,64}$'),
  actor_user_id uuid,
  actor_email text,
  note text check (note is null or char_length(note) <= 300),
  created_at timestamptz not null default now(),
  check ((kind = 'purchase' and order_id is not null and delta > 0)
      or (kind = 'use' and session_id is not null and delta = -1)
      or (kind = 'grant' and grant_key is not null and delta > 0))
);
create index credit_ledger_school_idx on sadira.credit_ledger (school_id, created_at desc);

alter table sadira.queue_sessions add column if not exists create_key text check (create_key is null or create_key ~ '^[A-Za-z0-9-]{16,64}$');
create unique index if not exists queue_sessions_create_key_idx on sadira.queue_sessions (created_by, create_key) where create_key is not null;

alter table sadira.payment_orders enable row level security;
alter table sadira.credit_ledger enable row level security;

create or replace function sadira.price_per_use() returns integer
language sql immutable set search_path = '' as $$ select 50000 $$;

create or replace function sadira.balance(p_school_id uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(delta), 0)::integer from sadira.credit_ledger where school_id = p_school_id
$$;

create or replace function sadira.lock_wallet(p_school_id uuid) returns void
language sql volatile set search_path = '' as $$
  select pg_advisory_xact_lock(hashtextextended('sadira-wallet:' || p_school_id::text, 0))
$$;

create or replace function sadira.expire_orders() returns void
language sql volatile security definer set search_path = '' as $$
  update sadira.payment_orders set status = 'expired' where status = 'pending' and expires_at <= now()
$$;

create or replace function sadira.teacher_schools() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct a.school_id
  from sadira.teacher_assignments a
  join sadira.schools s on s.id = a.school_id and s.status = 'active'
  where a.teacher_user_id = auth.uid()
$$;

create or replace function sadira.order_json(o sadira.payment_orders) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'order_id', o.id, 'reference', o.reference, 'school_id', o.school_id, 'quantity', o.quantity,
    'unit_price', o.unit_price, 'unique_code', o.unique_code, 'total_amount', o.total_amount, 'status', o.status,
    'sender_name', o.sender_name, 'transfer_date', o.transfer_date, 'submitted_at', o.submitted_at,
    'verified_at', o.verified_at, 'review_note', o.review_note, 'created_at', o.created_at, 'expires_at', o.expires_at)
$$;

create or replace function public.teacher_billing() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not sadira.is_active_teacher() then
    raise exception 'Akun guru belum aktif.' using errcode = '42501';
  end if;
  perform sadira.expire_orders();
  return jsonb_build_object(
    'unit_price', sadira.price_per_use(),
    'schools', coalesce((
      select jsonb_agg(jsonb_build_object('school_id', s.id, 'name', s.name, 'balance', sadira.balance(s.id)) order by s.name)
      from sadira.schools s where s.id in (select sadira.teacher_schools())), '[]'::jsonb),
    'orders', coalesce((
      select jsonb_agg(sadira.order_json(o) || jsonb_build_object('school_name', s.name, 'mine', o.requested_by = auth.uid()) order by o.created_at desc)
      from sadira.payment_orders o
      join sadira.schools s on s.id = o.school_id
      where o.id in (select x.id from sadira.payment_orders x
                     where x.school_id in (select sadira.teacher_schools())
                     order by x.created_at desc limit 20)), '[]'::jsonb));
end;
$$;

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
      from (select 1 + floor(random() * 999)::integer as code) c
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

create or replace function public.teacher_payment_submit(p_order_id uuid, p_sender_name text, p_transfer_date date) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  o sadira.payment_orders;
  nm text := sadira.clean_text(p_sender_name, 80);
begin
  if not sadira.is_active_teacher() then
    raise exception 'Akun guru belum aktif.' using errcode = '42501';
  end if;
  select * into o from sadira.payment_orders where id = p_order_id and school_id in (select sadira.teacher_schools()) for update;
  if not found then
    raise exception 'Tagihan tidak ditemukan.';
  end if;
  if o.status = 'paid' then
    return sadira.order_json(o) || jsonb_build_object('already', true);
  end if;
  if o.status not in ('pending', 'submitted') then
    raise exception 'Tagihan ini sudah tidak aktif. Buat tagihan baru bila perlu.';
  end if;
  if char_length(nm) < 2 then
    raise exception 'Isi nama pemilik rekening pengirim.';
  end if;
  if p_transfer_date is null or p_transfer_date > sadira.today() or p_transfer_date < sadira.today() - 14 then
    raise exception 'Tanggal transfer tidak valid.';
  end if;
  update sadira.payment_orders
  set status = 'submitted', sender_name = nm, transfer_date = p_transfer_date, submitted_at = coalesce(submitted_at, now())
  where id = o.id
  returning * into o;
  return sadira.order_json(o) || jsonb_build_object('already', false);
end;
$$;

create or replace function public.teacher_payment_cancel(p_order_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  o sadira.payment_orders;
begin
  if not sadira.is_active_teacher() then
    raise exception 'Akun guru belum aktif.' using errcode = '42501';
  end if;
  select * into o from sadira.payment_orders where id = p_order_id and school_id in (select sadira.teacher_schools()) for update;
  if not found then
    raise exception 'Tagihan tidak ditemukan.';
  end if;
  if o.status = 'cancelled' then
    return sadira.order_json(o) || jsonb_build_object('already', true);
  end if;
  if o.status <> 'pending' then
    raise exception 'Hanya tagihan yang belum dikonfirmasi transfernya yang dapat dibatalkan.';
  end if;
  update sadira.payment_orders set status = 'cancelled' where id = o.id returning * into o;
  return sadira.order_json(o) || jsonb_build_object('already', false);
end;
$$;

drop function if exists public.teacher_session_create(uuid, date, integer, integer);

create or replace function public.teacher_session_create(p_class_id uuid, p_session_date date, p_hours integer, p_max_tickets integer, p_idempotency_key text)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  c sadira.classes;
  existing sadira.queue_sessions;
  code text := sadira.random_code(12);
  sid uuid;
  exp timestamptz;
begin
  if coalesce(p_idempotency_key, '') !~ '^[A-Za-z0-9-]{16,64}$' then
    raise exception 'Kunci permintaan tidak valid. Muat ulang halaman.';
  end if;
  select * into existing from sadira.queue_sessions where created_by = auth.uid() and create_key = p_idempotency_key;
  if found then
    return jsonb_build_object('ok', true, 'session_id', existing.id, 'expires_at', existing.expires_at, 'replayed', true,
      'balance', sadira.balance(existing.school_id));
  end if;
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
  perform sadira.lock_wallet(c.school_id);
  select * into existing from sadira.queue_sessions where created_by = auth.uid() and create_key = p_idempotency_key;
  if found then
    return jsonb_build_object('ok', true, 'session_id', existing.id, 'expires_at', existing.expires_at, 'replayed', true,
      'balance', sadira.balance(existing.school_id));
  end if;
  if sadira.balance(c.school_id) < 1 then
    raise exception 'Kuota penggunaan sekolah habis. Beli kuota di bagian Kuota dan pembayaran.';
  end if;
  exp := greatest(now(), p_session_date::timestamp at time zone 'Asia/Jakarta') + make_interval(hours => p_hours);
  insert into sadira.queue_sessions (school_id, class_id, session_date, status, event_code_hash, expires_at, max_tickets, created_by, create_key)
  values (c.school_id, c.id, p_session_date, 'open', sadira.sha(code), exp, p_max_tickets, auth.uid(), p_idempotency_key)
  returning id into sid;
  insert into sadira.credit_ledger (school_id, delta, kind, session_id, actor_user_id)
  values (c.school_id, -1, 'use', sid, auth.uid());
  insert into sadira.queue_session_codes (session_id, event_code) values (sid, code);
  insert into sadira.queue_events (session_id, event_type, actor_user_id) values (sid, 'session_open', auth.uid());
  return jsonb_build_object('ok', true, 'session_id', sid, 'code', code, 'expires_at', exp, 'replayed', false,
    'balance', sadira.balance(c.school_id));
end;
$$;

create or replace function sadira.admin_payments() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform sadira.require_admin();
  perform sadira.expire_orders();
  return jsonb_build_object(
    'unit_price', sadira.price_per_use(),
    'open', coalesce((
      select jsonb_agg(sadira.order_json(o) || jsonb_build_object('school_name', s.name, 'requested_by_name', p.display_name)
        order by case o.status when 'submitted' then 0 else 1 end, o.created_at)
      from sadira.payment_orders o
      join sadira.schools s on s.id = o.school_id
      left join sadira.profiles p on p.user_id = o.requested_by
      where o.status in ('pending', 'submitted')), '[]'::jsonb),
    'recent', coalesce((
      select jsonb_agg(sadira.order_json(o) || jsonb_build_object('school_name', s.name, 'verified_by_email', o.verified_by_email)
        order by coalesce(o.verified_at, o.created_at) desc)
      from sadira.payment_orders o join sadira.schools s on s.id = o.school_id
      where o.id in (select x.id from sadira.payment_orders x
                     where x.status in ('paid', 'rejected', 'expired', 'cancelled')
                     order by coalesce(x.verified_at, x.created_at) desc limit 30)), '[]'::jsonb),
    'balances', coalesce((
      select jsonb_object_agg(s.id::text, sadira.balance(s.id)) from sadira.schools s), '{}'::jsonb));
end;
$$;

create or replace function sadira.admin_payment_confirm(p_order_id uuid, p_expected_total integer, p_note text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  o sadira.payment_orders;
begin
  perform sadira.require_admin();
  select * into o from sadira.payment_orders where id = p_order_id for update;
  if not found then
    raise exception 'Tagihan tidak ditemukan.';
  end if;
  if o.status = 'paid' then
    return jsonb_build_object('ok', true, 'already', true, 'balance', sadira.balance(o.school_id));
  end if;
  if o.status not in ('pending', 'submitted', 'expired') then
    raise exception 'Tagihan ini sudah ditolak atau dibatalkan.';
  end if;
  if p_expected_total is distinct from o.total_amount then
    raise exception 'Nominal tagihan tidak cocok. Muat ulang halaman lalu periksa lagi.';
  end if;
  perform sadira.lock_wallet(o.school_id);
  update sadira.payment_orders
  set status = 'paid', verified_by_email = sadira.server_actor(), verified_at = now(), review_note = nullif(sadira.clean_text(p_note, 300), '')
  where id = o.id;
  insert into sadira.credit_ledger (school_id, delta, kind, order_id, actor_user_id, actor_email)
  values (o.school_id, o.quantity, 'purchase', o.id, auth.uid(), sadira.server_actor())
  on conflict (order_id) do nothing;
  perform sadira.audit('payment_confirm', 'payment_order', o.id::text, jsonb_build_object('reference', o.reference, 'total', o.total_amount, 'quantity', o.quantity));
  return jsonb_build_object('ok', true, 'already', false, 'balance', sadira.balance(o.school_id));
end;
$$;

create or replace function sadira.admin_payment_reject(p_order_id uuid, p_note text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  o sadira.payment_orders;
begin
  perform sadira.require_admin();
  select * into o from sadira.payment_orders where id = p_order_id for update;
  if not found then
    raise exception 'Tagihan tidak ditemukan.';
  end if;
  if o.status = 'rejected' then
    return jsonb_build_object('ok', true, 'already', true);
  end if;
  if o.status not in ('pending', 'submitted', 'expired') then
    raise exception 'Tagihan yang sudah lunas atau dibatalkan tidak dapat ditolak.';
  end if;
  update sadira.payment_orders
  set status = 'rejected', verified_by_email = sadira.server_actor(), verified_at = now(), review_note = nullif(sadira.clean_text(p_note, 300), '')
  where id = o.id;
  perform sadira.audit('payment_reject', 'payment_order', o.id::text, jsonb_build_object('reference', o.reference));
  return jsonb_build_object('ok', true, 'already', false);
end;
$$;

create or replace function sadira.admin_grant_credit(p_school_id uuid, p_quantity integer, p_grant_key text, p_note text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  n integer;
begin
  perform sadira.require_admin();
  if not exists (select 1 from sadira.schools where id = p_school_id) then
    raise exception 'Sekolah tidak ditemukan.';
  end if;
  if coalesce(p_quantity, 0) not between 1 and 100 then
    raise exception 'Jumlah kuota harus 1–100.';
  end if;
  if coalesce(p_grant_key, '') !~ '^[A-Za-z0-9-]{16,64}$' then
    raise exception 'Kunci permintaan tidak valid. Muat ulang halaman.';
  end if;
  if char_length(sadira.clean_text(p_note, 300)) < 3 then
    raise exception 'Isi alasan pemberian kuota.';
  end if;
  perform sadira.lock_wallet(p_school_id);
  insert into sadira.credit_ledger (school_id, delta, kind, grant_key, actor_user_id, actor_email, note)
  values (p_school_id, p_quantity, 'grant', p_grant_key, auth.uid(), sadira.server_actor(), sadira.clean_text(p_note, 300))
  on conflict (grant_key) do nothing;
  get diagnostics n = row_count;
  if n > 0 then
    perform sadira.audit('grant_credit', 'school', p_school_id::text, jsonb_build_object('quantity', p_quantity));
  end if;
  return jsonb_build_object('ok', true, 'already', n = 0, 'balance', sadira.balance(p_school_id));
end;
$$;

create or replace function public.server_admin(p_actor_email text, p_action text, p_args jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  a jsonb := coalesce(p_args, '{}'::jsonb);
  actor text := lower(btrim(coalesce(p_actor_email, '')));
  ids uuid[];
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
  perform set_config('sadira.actor_email', actor, true);

  if p_action = 'summary' then
    perform sadira.expire_orders();
    return jsonb_build_object(
      'pending', (select count(*) from sadira.teacher_registrations where verification_status = 'pending'),
      'oldest_pending_at', (select min(created_at) from sadira.teacher_registrations where verification_status = 'pending'),
      'payments_waiting', (select count(*) from sadira.payment_orders where status = 'submitted'),
      'payments_open', (select count(*) from sadira.payment_orders where status in ('pending', 'submitted')));
  elsif p_action = 'overview' then
    return public.admin_overview() || jsonb_build_object('payments', sadira.admin_payments());
  elsif p_action = 'school_save' then
    return public.admin_school_save(nullif(a ->> 'school_id', '')::uuid, a ->> 'name', a ->> 'school_code', a ->> 'status');
  elsif p_action = 'class_save' then
    return public.admin_class_save(nullif(a ->> 'class_id', '')::uuid, nullif(a ->> 'school_id', '')::uuid,
      a ->> 'class_name', a ->> 'academic_year', a ->> 'status');
  elsif p_action = 'review_registration' then
    if jsonb_typeof(coalesce(a -> 'class_ids', '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(a -> 'class_ids', '[]'::jsonb)) > 50 then
      raise exception 'Daftar kelas tidak valid.' using errcode = '22023';
    end if;
    select coalesce(array_agg(x::uuid), '{}') into ids from jsonb_array_elements_text(coalesce(a -> 'class_ids', '[]'::jsonb)) x;
    return public.admin_review_registration(nullif(a ->> 'registration_id', '')::uuid, a ->> 'decision',
      nullif(a ->> 'school_id', '')::uuid, ids, a ->> 'note');
  elsif p_action = 'set_account_status' then
    return public.admin_set_account_status(nullif(a ->> 'user_id', '')::uuid, a ->> 'status');
  elsif p_action = 'assign_class' then
    return public.admin_assign_class(nullif(a ->> 'user_id', '')::uuid, nullif(a ->> 'class_id', '')::uuid, (a ->> 'assign')::boolean);
  elsif p_action = 'purge_old_data' then
    return public.admin_purge_old_data((a ->> 'days')::integer);
  elsif p_action = 'payment_confirm' then
    return sadira.admin_payment_confirm(nullif(a ->> 'order_id', '')::uuid, (a ->> 'expected_total')::integer, a ->> 'note');
  elsif p_action = 'payment_reject' then
    return sadira.admin_payment_reject(nullif(a ->> 'order_id', '')::uuid, a ->> 'note');
  elsif p_action = 'grant_credit' then
    return sadira.admin_grant_credit(nullif(a ->> 'school_id', '')::uuid, (a ->> 'quantity')::integer, a ->> 'grant_key', a ->> 'note');
  end if;
  raise exception 'Aksi tidak dikenal.' using errcode = '22023';
end;
$$;

revoke all on function sadira.price_per_use() from public, anon, authenticated;
revoke all on function sadira.balance(uuid) from public, anon, authenticated;
revoke all on function sadira.lock_wallet(uuid) from public, anon, authenticated;
revoke all on function sadira.expire_orders() from public, anon, authenticated;
revoke all on function sadira.teacher_schools() from public, anon, authenticated;
revoke all on function sadira.order_json(sadira.payment_orders) from public, anon, authenticated;
revoke all on function sadira.admin_payments() from public, anon, authenticated;
revoke all on function sadira.admin_payment_confirm(uuid, integer, text) from public, anon, authenticated;
revoke all on function sadira.admin_payment_reject(uuid, text) from public, anon, authenticated;
revoke all on function sadira.admin_grant_credit(uuid, integer, text, text) from public, anon, authenticated;
revoke all on function public.teacher_billing() from public, anon;
revoke all on function public.teacher_payment_create(uuid, integer, text) from public, anon;
revoke all on function public.teacher_payment_submit(uuid, text, date) from public, anon;
revoke all on function public.teacher_payment_cancel(uuid) from public, anon;
revoke all on function public.teacher_session_create(uuid, date, integer, integer, text) from public, anon;
revoke all on function public.server_admin(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.teacher_billing() to authenticated;
grant execute on function public.teacher_payment_create(uuid, integer, text) to authenticated;
grant execute on function public.teacher_payment_submit(uuid, text, date) to authenticated;
grant execute on function public.teacher_payment_cancel(uuid) to authenticated;
grant execute on function public.teacher_session_create(uuid, date, integer, integer, text) to authenticated;
grant execute on function public.server_admin(text, text, jsonb) to service_role;
