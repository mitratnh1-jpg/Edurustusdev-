alter table edu.accounts add column if not exists blocked_at timestamptz;
alter table edu.order_items add column if not exists discount integer not null default 0;
alter table edu.order_items drop constraint if exists order_items_discount;
alter table edu.order_items add constraint order_items_discount check (discount >= 0);

insert into edu.meta (k, v) values ('tahun_diskon_bulan', 1), ('tahun_diskon_sekali', 1) on conflict (k) do nothing;

create table if not exists edu.email_blokir (
  sidik text primary key check (sidik ~ '^[0-9a-f]{64}$'),
  petunjuk text not null check (char_length(petunjuk) <= 200),
  user_id uuid references auth.users (id) on delete set null,
  actor text not null check (char_length(actor) <= 200),
  reason text not null check (char_length(reason) <= 300),
  at timestamptz not null default now()
);
create index if not exists email_blokir_user_idx on edu.email_blokir (user_id);
alter table edu.email_blokir enable row level security;
revoke all on edu.email_blokir from public, anon, authenticated;

create or replace function edu.email_sidik(p_email text) returns text
language sql immutable set search_path = '' as $$
  with e as (select lower(btrim(coalesce(p_email, ''))) as v),
       d as (select split_part(split_part(v, '@', 1), '+', 1) as nama, split_part(v, '@', 2) as host from e)
  select case when nama = '' or host = '' then null
    else encode(sha256(convert_to(case when host in ('gmail.com', 'googlemail.com') then replace(nama, '.', '') || '@gmail.com' else nama || '@' || host end, 'UTF8')), 'hex') end
  from d
$$;
revoke all on function edu.email_sidik(text) from public, anon, authenticated;

create or replace function edu.email_petunjuk(p_email text) returns text
language sql immutable set search_path = '' as $$
  select left(left(split_part(lower(p_email), '@', 1), 2) || '***@' || split_part(lower(p_email), '@', 2), 200)
$$;
revoke all on function edu.email_petunjuk(text) from public, anon, authenticated;

create or replace function edu.tolak_email_blokir() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.email is not distinct from old.email then
    return new;
  end if;
  if exists (select 1 from edu.email_blokir b where b.sidik = edu.email_sidik(new.email)) then
    raise exception 'Email ini diblokir admin Rutusdev Edu.' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function edu.tolak_email_blokir() from public, anon, authenticated;
drop trigger if exists edu_tolak_email_blokir on auth.users;
create trigger edu_tolak_email_blokir before insert or update of email on auth.users
  for each row execute function edu.tolak_email_blokir();

create or replace function edu.lepas_blokir() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.suspended_at is null and old.blocked_at is not null then
    delete from edu.email_blokir where user_id = new.user_id;
    new.blocked_at := null;
  end if;
  return new;
end;
$$;
revoke all on function edu.lepas_blokir() from public, anon, authenticated;
drop trigger if exists edu_lepas_blokir on edu.accounts;
create trigger edu_lepas_blokir before update on edu.accounts for each row execute function edu.lepas_blokir();

create or replace function edu.gratis_setelah_ditolak() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into edu.trial_reviews (user_id, status, actor, reason)
  values (new.user_id, 'approved', coalesce(new.verified_by_email, 'sistem'), 'Paket ' || new.reference || ' ditolak, akun memakai PRO Gratis')
  on conflict (user_id) do nothing;
  return null;
end;
$$;
revoke all on function edu.gratis_setelah_ditolak() from public, anon, authenticated;
drop trigger if exists edu_gratis_setelah_ditolak on edu.orders;
create trigger edu_gratis_setelah_ditolak after update of status on edu.orders
  for each row when (new.status = 'rejected' and old.status is distinct from 'rejected') execute function edu.gratis_setelah_ditolak();

insert into edu.trial_reviews (user_id, status, actor, reason)
select distinct on (o.user_id) o.user_id, 'approved', coalesce(o.verified_by_email, 'sistem'), 'Paket ' || o.reference || ' ditolak, akun memakai PRO Gratis'
from edu.orders o where o.status = 'rejected' order by o.user_id, o.created_at desc
on conflict (user_id) do nothing;

CREATE OR REPLACE FUNCTION edu.entitlement(p_uid uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  e jsonb;
  le timestamptz;
  c jsonb;
  rv text;
begin
  if exists (select 1 from edu.accounts where user_id = p_uid and suspended_at is not null) then
    return jsonb_build_object('status', 'none', 'plan', null, 'features', '[]'::jsonb, 'docs_limit', 0, 'storage_mb', 0,
      'submissions_month', 0, 'provisional', false, 'items', '[]'::jsonb, 'suspended', true,
      'blocked', exists (select 1 from edu.accounts where user_id = p_uid and blocked_at is not null));
  end if;
  e := edu.ent_base(p_uid);
  if e ->> 'status' = 'active' then
    return e || jsonb_build_object('students_cap', edu.paid_students_cap(e));
  end if;
  le := edu.last_end(p_uid);
  if le is not null then
    if le + interval '120 days' > now() then
      e := e || jsonb_build_object('delete_at', le + interval '120 days');
    end if;
    return e;
  end if;
  c := edu.trial_cfg();
  if coalesce((c ->> 'trial_on')::integer, 0) = 1 and exists (select 1 from auth.users u where u.id = p_uid) then
    select r.status into rv from edu.trial_reviews r where r.user_id = p_uid;
    if coalesce((c ->> 'trial_approval')::integer, 0) = 1 and rv is distinct from 'approved' then
      return e || jsonb_build_object(case when rv = 'rejected' then 'trial_rejected' else 'trial_pending' end, true);
    end if;
    if rv = 'rejected' then
      return e || jsonb_build_object('trial_rejected', true);
    end if;
    return jsonb_build_object('status', 'active', 'plan', 'trial', 'plan_name', 'PRO Gratis',
      'features', to_jsonb(edu.expand(array['studio', 'hadir'])),
      'docs_limit', coalesce((c ->> 'trial_docs')::integer, 2),
      'storage_mb', coalesce((c ->> 'trial_mb')::integer, 20),
      'submissions_month', coalesce((c ->> 'trial_submissions')::integer, 60),
      'provisional', false, 'items', '[]'::jsonb, 'trial', true,
      'trial_students', coalesce((c ->> 'trial_students')::integer, 30));
  end if;
  return e;
end;
$function$;

create or replace function edu.batas_gratis(p_ent jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce((p_ent ->> 'trial')::boolean, false)
      or (p_ent ->> 'status' = 'none' and not p_ent ? 'trial_pending' and not coalesce((p_ent ->> 'suspended')::boolean, false))
$$;
revoke all on function edu.batas_gratis(jsonb) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION edu.student_quota_take(p_uid uuid, p_n integer, p_app text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  e jsonb := edu.entitlement(p_uid);
  cap integer;
  cur integer;
begin
  if not edu.batas_gratis(e) or coalesce(p_n, 0) <= 0 then
    return;
  end if;
  cap := coalesce((e ->> 'trial_students')::integer, (edu.trial_cfg() ->> 'trial_students')::integer, 30);
  perform pg_advisory_xact_lock(hashtext('edu-murid'), hashtext(p_uid::text));
  insert into edu.student_quota (user_id, used)
  values (p_uid, (select count(*) from public.students where user_id = p_uid))
  on conflict (user_id) do nothing;
  select used into cur from edu.student_quota where user_id = p_uid;
  if cur + p_n > cap then
    raise exception 'Akun tanpa paket berbayar memakai batas PRO Gratis: % murid, sudah terpakai % dari %. Murid yang sudah ada tetap bisa dibuka, diubah, dan diekspor di semua aplikasi. Murid yang dihapus tidak mengembalikan kuota. Tambah murid tanpa batas dengan paket berbayar di halaman Akun.', cap, cur, cap using errcode = 'P0001';
  end if;
  update edu.student_quota set used = used + p_n, updated_at = now() where user_id = p_uid;
  insert into edu.student_quota_log (user_id, app, delta) values (p_uid, p_app, p_n);
end;
$function$;

CREATE OR REPLACE FUNCTION public.hadir_student_limit()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  e jsonb;
  cap integer;
begin
  if auth.uid() is not null and auth.uid() <> new.user_id then
    return new;
  end if;
  if exists (select 1 from public.students where id = new.id) then
    return new;
  end if;
  e := edu.entitlement(new.user_id);
  if coalesce((e ->> 'suspended')::boolean, false) then
    raise exception 'Akun ini ditangguhkan admin. Data lama tetap disimpan. Hubungi admin Rutusdev Edu.' using errcode = 'P0001';
  end if;
  if e ? 'trial_pending' then
    raise exception 'PRO Gratis Anda menunggu persetujuan admin. Data baru bisa ditambahkan setelah disetujui atau setelah memilih paket berbayar.' using errcode = 'P0001';
  end if;
  if edu.batas_gratis(e) then
    perform edu.student_quota_take(new.user_id, 1, 'hadir');
    return new;
  end if;
  cap := edu.paid_students_cap(e);
  if cap is not null then
    perform pg_advisory_xact_lock(hashtext('edu-murid'), hashtext(new.user_id::text));
    if (select count(*) from public.students where user_id = new.user_id) >= cap then
      raise exception 'Paket Anda mencakup maksimal % murid terdaftar. Hapus murid yang sudah tidak aktif, atau tambahkan Lisensi Hadir di halaman Akun untuk murid tanpa batas.', cap using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.hadir_trial_pending()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  e jsonb;
begin
  if auth.uid() is not null and auth.uid() <> new.user_id then
    return new;
  end if;
  if tg_table_name = 'classes' and exists (select 1 from public.classes where id = new.id) then
    return new;
  end if;
  e := edu.entitlement(new.user_id);
  if coalesce((e ->> 'suspended')::boolean, false) then
    raise exception 'Akun ini ditangguhkan admin. Data lama tetap disimpan. Hubungi admin Rutusdev Edu.' using errcode = 'P0001';
  end if;
  if e ? 'trial_pending' then
    raise exception 'PRO Gratis Anda menunggu persetujuan admin. Data baru bisa ditambahkan setelah disetujui atau setelah memilih paket berbayar.' using errcode = 'P0001';
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.hadir_trial_volume()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  e jsonb;
  cap integer;
  n integer;
  monthly boolean := tg_table_name <> 'classes';
  what text := case tg_table_name when 'classes' then 'kelas' when 'attendance_sessions' then 'sesi presensi per bulan'
                 when 'journals' then 'jurnal per bulan' else 'transaksi kas per bulan' end;
begin
  if auth.uid() is not null and auth.uid() <> new.user_id then
    return new;
  end if;
  if tg_table_name = 'classes' and exists (select 1 from public.classes where id = new.id) then
    return new;
  end if;
  e := edu.entitlement(new.user_id);
  if not edu.batas_gratis(e) then
    return new;
  end if;
  select v into cap from edu.meta where k = case when monthly then 'trial_month_' else 'trial_cap_' end || tg_table_name;
  if cap is null then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtext('edu-' || tg_table_name), hashtext(new.user_id::text));
  if monthly then
    execute format('select count(*) from public.%I where user_id = $1 and created_at >= $2', tg_table_name) into n using new.user_id, edu.month_start();
  else
    execute format('select count(*) from public.%I where user_id = $1', tg_table_name) into n using new.user_id;
  end if;
  if n >= cap then
    raise exception 'Batas PRO Gratis % % tercapai. Data lama tetap bisa dibuka, diubah, dan diekspor.% Pilih paket berbayar di halaman Akun untuk menambah lagi.',
      cap, what, case when monthly then ' Batas bulanan diisi ulang awal bulan depan.' else '' end using errcode = 'P0001';
  end if;
  return new;
end;
$function$;

create or replace function edu.diskon_tahun(p_uid uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select case
    when p_uid is not null and coalesce((select v from edu.meta where k = 'tahun_diskon_sekali'), 1) = 1
      and exists (select 1 from edu.orders o join edu.order_items i on i.order_id = o.id
                  where o.user_id = p_uid and i.discount > 0 and o.status in ('pending', 'submitted', 'paid')) then 0
    else least(greatest(coalesce((select v from edu.meta where k = 'tahun_diskon_bulan'), 1), 0), 6) end
$$;
revoke all on function edu.diskon_tahun(uuid) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.hadir_class_limit()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  e jsonb;
begin
  if auth.uid() is not null and auth.uid() <> new.user_id then
    return new;
  end if;
  if exists (select 1 from public.classes where id = new.id) then
    return new;
  end if;
  e := edu.entitlement(new.user_id);
  if edu.batas_gratis(e) or coalesce((e ->> 'suspended')::boolean, false) then
    return new;
  end if;
  if (select count(*) from public.classes where user_id = new.user_id) >= 2 and not edu.has_feature(new.user_id, 'hadir') then
    raise exception 'Paket Anda belum mencakup Hadir: maksimal 2 kelas. Tambah kelas tanpa batas dengan Lisensi Hadir atau Paket PRO Terintegrasi di halaman Akun.' using errcode = 'P0001';
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION edu.plans_json()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'kind', kind, 'seats', seats, 'monthly_price', monthly_price,
    'quarter_price', monthly_price * 3, 'semester_price', monthly_price * 6, 'year_price', monthly_price * 12, 'year_first_price', monthly_price * (12 - edu.diskon_tahun(null)), 'year_discount_months', edu.diskon_tahun(null), 'year_discount_once', coalesce((select m.v from edu.meta m where m.k = 'tahun_diskon_sekali'), 1) = 1, 'features', to_jsonb(edu.expand(features)),
    'docs_limit', docs_limit, 'storage_mb', storage_mb, 'submissions_month', submissions_month, 'students_cap', students_cap) order by sort), '[]'::jsonb)
  from edu.plans where active;
$function$;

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
    'verified_at', o.verified_at, 'review_note', o.review_note, 'created_at', o.created_at, 'expires_at', o.expires_at)
$function$;

CREATE OR REPLACE FUNCTION public.edu_checkout(p_items jsonb, p_idempotency_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  potong integer := 0;
  harga integer;
begin
  perform edu.assert_not_app_origin();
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
  perform pg_advisory_xact_lock(hashtext('edu-checkout'), hashtext(uid::text));
  potong := edu.diskon_tahun(uid);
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
    harga := pl.monthly_price * case per when 'quarter' then 3 when 'semester' then 6 else 12 - potong end;
    rows := rows || jsonb_build_object('plan', pl.code, 'kind', pl.kind, 'features', to_jsonb(pl.features), 'period', per,
      'months', case per when 'quarter' then 3 when 'semester' then 6 else 12 end,
      'amount', harga, 'discount', case when per = 'year' then pl.monthly_price * potong else 0 end, 'school_id', sid);
    base := base + harga;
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
  insert into edu.order_items (order_id, plan_code, period, months, amount, discount, school_id)
  select o.id, r ->> 'plan', r ->> 'period', (r ->> 'months')::integer, (r ->> 'amount')::integer, (r ->> 'discount')::integer, nullif(r ->> 'school_id', '')::uuid
  from jsonb_array_elements(rows) r;
  return edu.order_json(o) || jsonb_build_object('replayed', false);
end;
$function$;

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

create or replace function public.server_edu_aturan(p_actor_email text, p_action text, p_args jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  a jsonb := coalesce(p_args, '{}'::jsonb);
  actor text := lower(btrim(coalesce(p_actor_email, '')));
  why text;
  uid uuid;
  em text;
  sd text;
  bln integer;
  sekali integer;
  lama jsonb;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Akses server ditolak.' using errcode = '42501';
  end if;
  if char_length(actor) > 200 or actor !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Identitas admin tidak valid.' using errcode = '22023';
  end if;
  if p_action = 'blokir_daftar' then
    return jsonb_build_object('rows', coalesce((select jsonb_agg(jsonb_build_object('sidik', b.sidik, 'email', coalesce(lower(u.email), b.petunjuk),
        'user_id', b.user_id, 'actor', b.actor, 'reason', b.reason, 'at', b.at) order by b.at desc)
      from (select * from edu.email_blokir order by at desc limit 200) b left join auth.users u on u.id = b.user_id), '[]'::jsonb));
  elsif p_action = 'blokir' then
    why := edu.need_reason(a);
    uid := (a ->> 'user_id')::uuid;
    if uid is null and a ? 'order_id' then
      select o.user_id into uid from edu.orders o where o.id = (a ->> 'order_id')::uuid;
    end if;
    select u.email into em from auth.users u where u.id = uid;
    sd := edu.email_sidik(em);
    if sd is null then
      raise exception 'Akun tidak ditemukan.';
    end if;
    if sd = edu.email_sidik(actor) or exists (select 1 from sadira.profiles p where p.user_id = uid and p.role = 'super_admin') then
      raise exception 'Akun admin tidak bisa diblokir.' using errcode = '22023';
    end if;
    insert into edu.accounts (user_id, suspended_at, blocked_at, reason, actor, updated_at) values (uid, now(), now(), why, actor, now())
    on conflict (user_id) do update set suspended_at = coalesce(edu.accounts.suspended_at, now()), blocked_at = coalesce(edu.accounts.blocked_at, now()),
      reason = excluded.reason, actor = excluded.actor, updated_at = now();
    insert into edu.email_blokir (sidik, petunjuk, user_id, actor, reason) values (sd, edu.email_petunjuk(em), uid, actor, why)
    on conflict (sidik) do update set user_id = excluded.user_id, actor = excluded.actor, reason = excluded.reason, at = now();
    insert into edu.audit (actor, action, user_id, detail) values (actor, 'blokir', uid, jsonb_build_object('reason', why));
    return jsonb_build_object('ok', true, 'email', lower(em), 'users', jsonb_build_array(uid));
  elsif p_action = 'pemilik' then
    uid := (a ->> 'user_id')::uuid;
    if uid is null and a ? 'order_id' then
      select o.user_id into uid from edu.orders o where o.id = (a ->> 'order_id')::uuid;
    elsif uid is null then
      select b.user_id into uid from edu.email_blokir b where b.sidik = a ->> 'sidik';
    end if;
    return jsonb_build_object('user_id', uid, 'email', (select lower(u.email) from auth.users u where u.id = uid),
      'admin', exists (select 1 from sadira.profiles p where p.user_id = uid and p.role = 'super_admin'));
  elsif p_action = 'buka_blokir' then
    why := edu.need_reason(a);
    sd := a ->> 'sidik';
    select b.user_id into uid from edu.email_blokir b where b.sidik = sd;
    if not found then
      raise exception 'Email ini tidak ada di daftar blokir.';
    end if;
    if uid is not null then
      update edu.accounts set suspended_at = null, reason = why, actor = p_actor_email, updated_at = now() where user_id = uid;
    end if;
    delete from edu.email_blokir where sidik = sd;
    insert into edu.audit (actor, action, user_id, detail) values (actor, 'buka_blokir', uid, jsonb_build_object('reason', why));
    return jsonb_build_object('ok', true, 'users', case when uid is null then '[]'::jsonb else jsonb_build_array(uid) end);
  elsif p_action = 'diskon_tahun' then
    why := edu.need_reason(a);
    bln := (a ->> 'bulan')::integer;
    sekali := (a ->> 'sekali')::integer;
    if bln is null or bln not between 0 and 6 or sekali is null or sekali not in (0, 1) then
      raise exception 'Diskon harus 0 sampai 6 bulan.' using errcode = '22023';
    end if;
    select jsonb_object_agg(k, v) into lama from edu.meta where k in ('tahun_diskon_bulan', 'tahun_diskon_sekali');
    insert into edu.meta as m (k, v) values ('tahun_diskon_bulan', bln), ('tahun_diskon_sekali', sekali) on conflict (k) do update set v = excluded.v;
    insert into edu.audit (actor, action, detail) values (actor, 'diskon_tahun', jsonb_build_object('before', lama, 'after', jsonb_build_object('bulan', bln, 'sekali', sekali), 'reason', why));
    update edu.meta set v = v + 1 where k = 'catalog';
    return jsonb_build_object('ok', true, 'bulan', bln, 'sekali', sekali);
  end if;
  raise exception 'Aksi tidak dikenal.' using errcode = '22023';
end;
$$;
revoke all on function public.server_edu_aturan(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_edu_aturan(text, text, jsonb) to service_role;

notify pgrst, 'reload schema';
