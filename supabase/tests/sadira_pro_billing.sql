\set ON_ERROR_STOP 0
update edu.meta set v = 0 where k = 'sadira_free';
insert into auth.users (id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000b1','guru1@x','{"display_name":"Guru Bayar"}');
set role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal1"}',false);
select public.register_teacher('Guru Bayar','SD Bayar','SD-B','0812','');
reset role;
set role service_role;
select set_config('request.jwt.claims','{"role":"service_role"}',false);
select public.server_admin('admin@rutusdev.com','school_save','{"name":"SD Bayar","school_code":"SD-B","status":"active"}') ->> 'school_id' as sb \gset
select public.server_admin('admin@rutusdev.com','class_save',json_build_object('school_id',:'sb','class_name','VI B','academic_year','2026/2027','status','active')::jsonb) ->> 'class_id' as cb \gset
reset role;
select r.id as rid from sadira.teacher_registrations r where r.user_id='00000000-0000-0000-0000-0000000000b1' \gset
set role service_role;
select public.server_admin('admin@rutusdev.com','review_registration',json_build_object('registration_id',:'rid','decision','approve','school_id',:'sb','class_ids',json_build_array(:'cb'))::jsonb) ->> 'ok';
reset role;
set role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal1"}',false);
\echo '--- T1 sesi tanpa kuota (harus ditolak: kuota habis)'
select public.teacher_session_create(:'cb', (now() at time zone 'Asia/Jakarta')::date, 4, 100, 'sesi-key-0000000001');
\echo '--- T2 billing awal: harga 50000, saldo 0'
select public.teacher_billing() -> 'unit_price' as price, public.teacher_billing() -> 'schools' -> 0 -> 'balance' as bal;
\echo '--- T3 kunci tidak valid'
select public.teacher_payment_create(:'sb', 2, 'pendek');
\echo '--- T4 buat tagihan 2x lalu ulang dengan kunci sama (replayed true, id sama)'
select public.teacher_payment_create(:'sb', 2, 'bayar-key-000000001') as o1 \gset
select :'o1'::jsonb ->> 'order_id' as oid, :'o1'::jsonb ->> 'total_amount' as tot \gset
select (:'o1'::jsonb ->> 'replayed') r1, (:'o1'::jsonb ->> 'total_amount')::int between 100001 and 100999 as total_ok, :'o1'::jsonb ->> 'reference' ~ '^SDR-' as ref_ok;
select (x ->> 'order_id') = :'oid' as same_id, x ->> 'replayed' r2 from public.teacher_payment_create(:'sb', 5, 'bayar-key-000000001') x;
\echo '--- T5 jumlah 21 ditolak'
select public.teacher_payment_create(:'sb', 21, 'bayar-key-000000002');
\echo '--- T6 tanggal masa depan ditolak'
select public.teacher_payment_submit(:'oid', 'Budi', (now() at time zone 'Asia/Jakarta')::date + 1);
\echo '--- T7 submit dua kali (idempoten, submitted_at sama)'
select public.teacher_payment_submit(:'oid', 'Budi Santoso', (now() at time zone 'Asia/Jakarta')::date) ->> 'submitted_at' as s1 \gset
select (public.teacher_payment_submit(:'oid', 'Budi Santoso', (now() at time zone 'Asia/Jakarta')::date) ->> 'submitted_at') = :'s1' as same_submit;
\echo '--- T8 batal setelah submitted ditolak'
select public.teacher_payment_cancel(:'oid');
\echo '--- T9 guru memanggil server_admin (permission denied)'
select public.server_admin('x@y.co','payment_confirm','{}');
reset role;
set role service_role;
select set_config('request.jwt.claims','{"role":"service_role"}',false);
\echo '--- T10 summary payments_waiting=1'
select public.server_admin('admin@rutusdev.com','summary','{}') -> 'payments_waiting';
\echo '--- T11 konfirmasi dengan nominal salah ditolak'
select public.server_admin('admin@rutusdev.com','payment_confirm',json_build_object('order_id',:'oid','expected_total',1)::jsonb);
\echo '--- T12 konfirmasi benar, lalu ulang (already true, saldo tetap 2)'
select public.server_admin('admin@rutusdev.com','payment_confirm',json_build_object('order_id',:'oid','expected_total',:'tot'::int,'note','mutasi cocok')::jsonb);
select public.server_admin('admin@rutusdev.com','payment_confirm',json_build_object('order_id',:'oid','expected_total',:'tot'::int)::jsonb);
\echo '--- T13 tolak setelah lunas ditolak'
select public.server_admin('admin@rutusdev.com','payment_reject',json_build_object('order_id',:'oid')::jsonb);
\echo '--- T14 grant dua kali dengan kunci sama (saldo 3, already true kedua)'
select public.server_admin('admin@rutusdev.com','grant_credit',json_build_object('school_id',:'sb','quantity',1,'grant_key','grant-key-00000001','note','kompensasi')::jsonb);
select public.server_admin('admin@rutusdev.com','grant_credit',json_build_object('school_id',:'sb','quantity',1,'grant_key','grant-key-00000001','note','kompensasi')::jsonb);
\echo '--- T15 overview memuat payments'
select jsonb_array_length(x -> 'payments' -> 'recent') recent, x -> 'payments' -> 'balances' ->> :'sb' bal from public.server_admin('admin@rutusdev.com','overview','{}') x;
reset role;
set role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal1"}',false);
\echo '--- T16 buat sesi, ulang dengan kunci sama (replayed, saldo 2 tetap)'
select x ->> 'balance' bal, x ->> 'replayed' rp, x ? 'code' has_code from public.teacher_session_create(:'cb', (now() at time zone 'Asia/Jakarta')::date, 4, 100, 'sesi-key-0000000001') x;
select x ->> 'balance' bal, x ->> 'replayed' rp, x ? 'code' has_code from public.teacher_session_create(:'cb', (now() at time zone 'Asia/Jakarta')::date, 4, 100, 'sesi-key-0000000001') x;
select public.teacher_session_create(:'cb', (now() at time zone 'Asia/Jakarta')::date, 4, 100, 'sesi-key-0000000002') ->> 'balance';
select public.teacher_session_create(:'cb', (now() at time zone 'Asia/Jakarta')::date, 4, 100, 'sesi-key-0000000003') ->> 'balance';
\echo '--- T17 kuota habis'
select public.teacher_session_create(:'cb', (now() at time zone 'Asia/Jakarta')::date, 4, 100, 'sesi-key-0000000004');
\echo '--- T18 batal tagihan pending + idempoten; maksimal 3 tagihan terbuka'
select public.teacher_payment_create(:'sb', 1, 'bayar-key-000000010') ->> 'order_id' as o2 \gset
select public.teacher_payment_cancel(:'o2') ->> 'already';
select public.teacher_payment_cancel(:'o2') ->> 'already';
select public.teacher_payment_create(:'sb', 1, 'bayar-key-000000011') ->> 'status';
select public.teacher_payment_create(:'sb', 1, 'bayar-key-000000012') ->> 'status';
select public.teacher_payment_create(:'sb', 1, 'bayar-key-000000013') ->> 'status';
select public.teacher_payment_create(:'sb', 1, 'bayar-key-000000014');
\echo '--- T19 akses langsung tabel ditolak'
select count(*) from sadira.credit_ledger;
reset role;
\echo '--- ledger akhir'
select kind, delta, actor_email from sadira.credit_ledger order by id;
select sum(delta) saldo from sadira.credit_ledger;
select count(distinct total_amount) = count(*) as unik from sadira.payment_orders where status in ('pending','submitted');
select actor_email, action from sadira.admin_audit_logs where action in ('payment_confirm','grant_credit','payment_reject') order by id;
