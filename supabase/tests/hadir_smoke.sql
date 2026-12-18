\set ON_ERROR_STOP 1
update edu.meta set v = 0 where k = 'trial_on';
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'a@x.id'), ('00000000-0000-0000-0000-00000000000b', 'b@x.id');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', false);
insert into public.profiles (id, nama_lengkap, nama_sekolah) values ('00000000-0000-0000-0000-00000000000a', 'Guru A', 'SMP 1');
insert into public.classes (id, user_id, nama_kelas, mapel) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'VII A', 'IPA');
insert into public.students (id, user_id, class_id, nama) values ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', 'Budi');
insert into public.attendance_sessions (id, user_id, class_id, tanggal) values ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', '2026-12-01');
insert into public.attendance_records (session_id, student_id, status) values ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'H');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', false);
do $$ begin if (select count(*) from public.classes) + (select count(*) from public.students) + (select count(*) from public.attendance_records) <> 0 then raise exception 'B melihat data A'; end if; end $$;
reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
do $$ begin perform 1 from public.students; raise exception 'anon membaca murid'; exception when insufficient_privilege then null; end $$;
do $$ begin if to_regprocedure('public.get_public_share(text)') is not null then raise exception 'tautan publik masih ada'; end if; end $$;
reset role;
select 'HADIR: semua uji lulus';
