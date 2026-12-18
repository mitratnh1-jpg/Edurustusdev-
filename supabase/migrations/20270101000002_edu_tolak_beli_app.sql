create or replace function edu.assert_not_app_origin() returns void
language plpgsql stable set search_path = '' as $$
declare
  h jsonb;
  o text;
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then
    h := null;
  end;
  o := lower(rtrim(coalesce(h->>'origin', ''), '/'));
  if o = 'https://app.edu.rutusdev.com' then
    raise exception 'Pembelian tidak tersedia di aplikasi. Kelola langganan di situs web.' using errcode = '42501';
  end if;
end $$;
revoke all on function edu.assert_not_app_origin() from public, anon, authenticated;

create or replace function public.edu_checkout(p_items jsonb, p_idempotency_key text)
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
      'amount', case per when 'quarter' then pl.monthly_price * 3 when 'semester' then pl.monthly_price * 6 else coalesce(pl.year_price, pl.monthly_price * 10) end, 'school_id', sid);
    base := base + case per when 'quarter' then pl.monthly_price * 3 when 'semester' then pl.monthly_price * 6 else coalesce(pl.year_price, pl.monthly_price * 10) end;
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
$function$;

create or replace function public.edu_order_submit(p_order_id uuid, p_sender_name text, p_transfer_date date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  o edu.orders;
begin
  perform edu.assert_not_app_origin();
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
$function$;

create or replace function public.edu_order_cancel(p_order_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  o edu.orders;
begin
  perform edu.assert_not_app_origin();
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
$function$;

create or replace function public.teacher_payment_create(p_school_id uuid, p_quantity integer, p_idempotency_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  o sadira.payment_orders;
  tries integer := 0;
begin
  perform edu.assert_not_app_origin();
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
$function$;

create or replace function public.teacher_payment_submit(p_order_id uuid, p_sender_name text, p_transfer_date date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  o sadira.payment_orders;
  nm text := sadira.clean_text(p_sender_name, 80);
begin
  perform edu.assert_not_app_origin();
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
$function$;

create or replace function public.teacher_payment_cancel(p_order_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  o sadira.payment_orders;
begin
  perform edu.assert_not_app_origin();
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
$function$;
