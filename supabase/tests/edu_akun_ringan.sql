\set ON_ERROR_STOP 1
create temp table hasil (uji text, ok boolean);
create temp table fungsi (nama text);
insert into fungsi values ('edu.my_email()'), ('edu.klaim_gagal(uuid,uuid)'), ('edu.sementara_habis(uuid)'), ('edu.diskon_tahun(uuid)'),
  ('edu.students_used(uuid)'), ('edu.trial_activity(uuid)'), ('edu.ent_base(uuid)'), ('edu.plans_json()');

insert into hasil select 'rencana query disimpan: ' || f.nama, (select l.lanname from pg_proc p join pg_language l on l.oid = p.prolang where p.oid = f.nama::regprocedure) = 'plpgsql' from fungsi f;
insert into hasil select 'tetap tertutup untuk guru dan pengunjung: ' || f.nama,
  not has_function_privilege('authenticated', f.nama, 'execute') and not has_function_privilege('anon', f.nama, 'execute') from fungsi f;
insert into hasil select 'tetap aman: ' || f.nama, (select p.prosecdef and p.provolatile = 's' and p.proconfig = array['search_path=""'] from pg_proc p where p.oid = f.nama::regprocedure) from fungsi f;

insert into hasil select 'indeks ganda presensi hilang', to_regclass('public.idx_att_records_session') is null;
insert into hasil select 'pasangan sesi dan murid tetap unik', exists (
  select 1 from pg_index where indexrelid = 'public.attendance_records_session_student_key'::regclass and indisunique and indisvalid);

update edu.meta set v = 2 where k = 'tahun_diskon_bulan';
insert into hasil select 'harga tahun pertama mengikuti diskon', count(*) > 0 and bool_and((p ->> 'year_first_price')::bigint = (p ->> 'monthly_price')::bigint * 10 and (p ->> 'year_discount_months')::integer = 2 and (p ->> 'year_discount_once')::boolean)
  from jsonb_array_elements(edu.plans_json()) p;
update edu.meta set v = 0 where k = 'tahun_diskon_sekali';
insert into hasil select 'pengaturan diskon terbaca langsung sesudah diubah', bool_and(not (p ->> 'year_discount_once')::boolean) from jsonb_array_elements(edu.plans_json()) p;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000b1', 'Ringan@x.id');
insert into edu.subscriptions (user_id, plan_code, starts_at, ends_at, grant_key)
  select '00000000-0000-0000-0000-0000000000b1', code, now() - interval '1 day', now() + interval '10 days', 'uji-ringan-0000000001' from edu.plans where kind = 'bundle' and active order by sort limit 1;
insert into hasil select 'paket aktif terbaca', edu.entitlement('00000000-0000-0000-0000-0000000000b1') ->> 'status' = 'active';
update edu.subscriptions set ends_at = now() - interval '2 days', starts_at = now() - interval '9 days' where grant_key = 'uji-ringan-0000000001';
insert into hasil select 'paket yang berakhir langsung terbaca di koneksi yang sama', edu.entitlement('00000000-0000-0000-0000-0000000000b1') ->> 'status' = 'grace';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
set role authenticated;
select public.edu_me() as m \gset
reset role;
insert into hasil select 'halaman akun tetap lengkap', :'m'::jsonb ->> 'email' = 'ringan@x.id'
  and :'m'::jsonb ?& array['entitlement', 'hadir_students', 'trial', 'plans', 'year_discount_months', 'sementara_habis', 'sadira', 'orders', 'schools', 'memberships'];

select uji, ok from hasil;
select case when bool_and(ok) then 'AKUN RINGAN LULUS ' || count(*) else 'ADA MASALAH: ' || string_agg(uji, '; ') filter (where not ok or ok is null) end from hasil;
