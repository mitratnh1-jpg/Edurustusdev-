\set ON_ERROR_STOP 1
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c1', 'notif@x.id', '{"display_name":"Guru Notif"}'),
  ('00000000-0000-0000-0000-0000000000c2', 'guru@sdn1.sch.id', '{}');
update edu.meta set v = 0 where k in ('trial_on', 'sadira_free');
update edu.plans set active = true where code in ('studio', 'complete');
insert into edu.trial_reviews (user_id, status, actor) values ('00000000-0000-0000-0000-0000000000c2', 'approved', 'uji');

do $$ begin
  if (select count(*) from edu.admin_events where kind = 'signup' and user_id in ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c2')) <> 2 then raise exception 'pendaftar baru tidak tercatat'; end if;
end $$;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated","aal":"aal1"}', false);
do $$ begin perform 1 from edu.admin_events; raise exception 'guru membaca notifikasi admin'; exception when insufficient_privilege then null; end $$;
do $$ begin perform public.server_admin_notif('x', 'feed', '{}'); raise exception 'guru memanggil feed admin'; exception when insufficient_privilege then null; end $$;
select public.register_teacher('Guru Notif', 'SD Notif', 'SD-NTF', '0812', '');
select public.edu_checkout(jsonb_build_array(jsonb_build_object('plan', 'studio', 'period', 'semester')), 'notif-uji-0000000001') ->> 'order_id' as oid \gset
select public.edu_order_submit(:'oid', 'Budi Transfer', current_date);
reset role;

do $$ declare e record; begin
  select * into e from edu.admin_events where kind = 'sadira_signup' and user_id = '00000000-0000-0000-0000-0000000000c1';
  if e.id is null or e.label <> 'SD Notif' then raise exception 'pendaftar SADIRA PRO tidak tercatat: %', row_to_json(e); end if;
  select * into e from edu.admin_events where kind = 'order_new' and user_id = '00000000-0000-0000-0000-0000000000c1';
  if e.id is null or e.ref !~ '^EDU-' or e.amount is null or coalesce(e.label, '') = '' then raise exception 'pesanan baru tidak lengkap: %', row_to_json(e); end if;
  select * into e from edu.admin_events where kind = 'order_submitted' and user_id = '00000000-0000-0000-0000-0000000000c1';
  if e.id is null or e.label <> 'Budi Transfer' then raise exception 'konfirmasi transfer tidak tercatat: %', row_to_json(e); end if;
end $$;

update sadira.teacher_registrations set verification_status = 'rejected' where user_id = '00000000-0000-0000-0000-0000000000c1';
update sadira.teacher_registrations set verification_status = 'pending' where user_id = '00000000-0000-0000-0000-0000000000c1';
do $$ begin
  if (select count(*) from edu.admin_events where kind = 'sadira_signup' and user_id = '00000000-0000-0000-0000-0000000000c1') <> 2 then raise exception 'pendaftaran ulang SADIRA PRO tidak tercatat'; end if;
end $$;

insert into sadira.payment_orders (reference, school_id, requested_by, idempotency_key, quantity, unit_price, unique_code, total_amount, expires_at)
select 'SDR-NTF001', s.id, '00000000-0000-0000-0000-0000000000c1', 'notif-uji-sadira-0001', 1, 10000, 7, 10007, now() + interval '1 day' from sadira.schools s limit 1;
insert into sadira.schools (name, school_code) select 'SD Notif', 'SD-NTF' where not exists (select 1 from sadira.payment_orders where reference = 'SDR-NTF001');
insert into sadira.payment_orders (reference, school_id, requested_by, idempotency_key, quantity, unit_price, unique_code, total_amount, expires_at)
select 'SDR-NTF001', s.id, '00000000-0000-0000-0000-0000000000c1', 'notif-uji-sadira-0001', 1, 10000, 7, 10007, now() + interval '1 day' from sadira.schools s where s.school_code = 'SD-NTF' and not exists (select 1 from sadira.payment_orders where reference = 'SDR-NTF001');
update sadira.payment_orders set status = 'submitted', sender_name = 'Ani' where reference = 'SDR-NTF001';
insert into edu.play_purchases (token_hash, user_id, product_id, plan_code, state) values (repeat('c', 64), '00000000-0000-0000-0000-0000000000c1', 'hadir_pro_guru', 'guru', 'active');
update edu.play_purchases set acknowledged = true where token_hash = repeat('c', 64);
update edu.play_purchases set state = 'revoked' where token_hash = repeat('c', 64);
do $$ begin
  if (select count(*) from edu.admin_events where ref = 'SDR-NTF001' and kind = 'sadira_order') <> 1 then raise exception 'pesanan SADIRA PRO tidak tercatat'; end if;
  if (select count(*) from edu.admin_events where ref = 'SDR-NTF001' and kind = 'sadira_submitted') <> 1 then raise exception 'konfirmasi SADIRA PRO tidak tercatat'; end if;
  if (select count(*) from edu.admin_events where kind = 'play_new' and ref = 'hadir_pro_guru') <> 1 then raise exception 'pembelian Google Play tidak tercatat'; end if;
  if (select count(*) from edu.admin_events where kind = 'play_revoked') <> 1 then raise exception 'pembatalan Google Play tidak tercatat sekali'; end if;
end $$;

do $$ begin perform edu.admin_event('jenis_salah', null, null, null, null); end $$;

set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
do $$ declare r jsonb; f jsonb; last bigint; first bigint; begin
  r := public.server_admin_notif('admin@rutusdev.com', 'feed', '{"limit":3}');
  if jsonb_array_length(r -> 'items') <> 3 then raise exception 'feed awal tidak dibatasi: %', r; end if;
  last := (r ->> 'last_id')::bigint;
  if ((r -> 'items' -> 2 ->> 'id')::bigint) <> last then raise exception 'feed awal bukan yang terbaru: %', r; end if;
  first := (select min((x ->> 'id')::bigint) from jsonb_array_elements(public.server_admin_notif('admin@rutusdev.com', 'feed', '{"limit":50}') -> 'items') x);
  f := public.server_admin_notif('admin@rutusdev.com', 'feed', jsonb_build_object('after', first));
  if (f -> 'items' -> 0 ->> 'id')::bigint <= first or (f -> 'items' -> 0 ->> 'id')::bigint > (f -> 'items' -> 1 ->> 'id')::bigint then raise exception 'feed lanjutan tidak urut setelah kursor: %', f; end if;
  f := public.server_admin_notif('admin@rutusdev.com', 'feed', jsonb_build_object('after', last));
  if jsonb_array_length(f -> 'items') <> 0 then raise exception 'feed setelah kursor terakhir tidak kosong'; end if;
  f := public.server_admin_notif('admin@rutusdev.com', 'feed', '{"limit":50}');
  if not exists (select 1 from jsonb_array_elements(f -> 'items') x where x ->> 'kind' = 'signup' and x ->> 'email' = 'notif@x.id' and (x ->> 'review')::boolean) then raise exception 'pendaftar perlu ditinjau tidak ditandai: %', f; end if;
  if exists (select 1 from jsonb_array_elements(f -> 'items') x where x ->> 'kind' = 'signup' and x ->> 'email' = 'guru@sdn1.sch.id' and (x ->> 'review')::boolean) then raise exception 'pendaftar yang sudah disetujui masih ditandai'; end if;
  if (public.server_admin_notif('admin@rutusdev.com', 'hapus', '{}') ->> 'error') <> 'action' then raise exception 'aksi tak dikenal diterima'; end if;
end $$;
reset role;

update edu.admin_events set at = now() - interval '100 days' where kind = 'play_revoked';
set role service_role;
select public.server_admin_notif('admin@rutusdev.com', 'feed', '{}') is not null;
reset role;
do $$ begin
  if exists (select 1 from edu.admin_events where kind = 'play_revoked') then raise exception 'notifikasi lebih dari 90 hari tidak dibersihkan'; end if;
end $$;

delete from auth.users where id = '00000000-0000-0000-0000-0000000000c1';
do $$ begin
  if exists (select 1 from edu.admin_events where user_id = '00000000-0000-0000-0000-0000000000c1') then raise exception 'notifikasi ikut terhapus bersama akun'; end if;
end $$;
select 'EDU ADMIN NOTIF: semua uji lulus' as hasil;
