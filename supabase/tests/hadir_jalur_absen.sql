\set ON_ERROR_STOP 1
\i supabase/migrations/20270111000000_hadir_jalur_absen.sql
update edu.meta set v = 0 where k = 'trial_on';
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000a01', 'a1@x.id'), ('00000000-0000-0000-0000-000000000a02', 'a2@x.id');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000a01","role":"authenticated"}', false);
insert into public.classes (id, user_id, nama_kelas, mapel) values ('a0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000a01', 'VII A', 'IPA');
insert into public.students (id, user_id, class_id, nama) values ('a0000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000a01', 'a0000000-0000-0000-0000-000000000001', 'Murid Uji');
insert into public.attendance_sessions (id, user_id, class_id, tanggal, mapel) values ('a0000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000a01', 'a0000000-0000-0000-0000-000000000001', '2026-12-01', 'IPA'), ('a0000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000a01', 'a0000000-0000-0000-0000-000000000001', '2026-12-01', 'IPA');
do $$ begin if (select jalur from public.classes limit 1) is not null or exists (select 1 from public.attendance_sessions where jalur <> 'mapel') then raise exception 'kelas lama harus belum berperan dan sesi lama tetap jalur mapel'; end if; end $$;
update public.classes set jalur = '{mapel,harian,bk}', bk_murid = '{"a0000000-0000-0000-0000-0000000000a1":""}' where id = 'a0000000-0000-0000-0000-000000000001';
do $$ begin if (select cardinality(jalur) from public.classes limit 1) <> 3 then raise exception 'satu kelas harus bisa memegang tiga jalur'; end if; end $$;
do $$ begin update public.classes set jalur = '{}'; raise exception 'jalur kosong diterima'; exception when check_violation then null; end $$;
do $$ begin update public.classes set jalur = '{piket}'; raise exception 'jalur asing diterima'; exception when check_violation then null; end $$;
do $$ begin update public.classes set jalur = array['mapel', null]; raise exception 'jalur null diterima'; exception when check_violation then null; end $$;
do $$ begin update public.classes set bk_murid = '[]'; raise exception 'daftar binaan salah bentuk diterima'; exception when check_violation then null; end $$;
insert into public.attendance_sessions (id, user_id, class_id, tanggal, mapel, jalur) values
  ('a0000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-000000000a01', 'a0000000-0000-0000-0000-000000000001', '2026-12-01', 'Absen harian', 'harian'),
  ('a0000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-000000000a01', 'a0000000-0000-0000-0000-000000000001', '2026-12-01', 'Bimbingan konseling', 'bk'),
  ('a0000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-000000000a01', 'a0000000-0000-0000-0000-000000000001', '2026-12-02', 'Absen harian', 'harian');
do $$ begin insert into public.attendance_sessions (user_id, class_id, tanggal, jalur) values ('00000000-0000-0000-0000-000000000a01', 'a0000000-0000-0000-0000-000000000001', '2026-12-01', 'harian'); raise exception 'absen harian ganda diterima'; exception when unique_violation then null; end $$;
do $$ begin insert into public.attendance_sessions (user_id, class_id, tanggal, jalur) values ('00000000-0000-0000-0000-000000000a01', 'a0000000-0000-0000-0000-000000000001', '2026-12-03', 'piket'); raise exception 'sesi berjalur asing diterima'; exception when check_violation then null; end $$;
insert into public.attendance_records (session_id, student_id, status) values ('a0000000-0000-0000-0000-0000000000c1', 'a0000000-0000-0000-0000-0000000000a1', 'S');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000a02","role":"authenticated"}', false);
do $$ begin if exists (select 1 from public.attendance_sessions) or exists (select 1 from public.classes) then raise exception 'guru lain melihat jalur absen'; end if; end $$;
do $$ begin update public.classes set jalur = '{bk}'; if found then raise exception 'guru lain mengubah jalur'; end if; end $$;
do $$ begin insert into public.attendance_sessions (user_id, class_id, tanggal, jalur) values ('00000000-0000-0000-0000-000000000a02', 'a0000000-0000-0000-0000-000000000001', '2026-12-05', 'harian'); raise exception 'guru lain mengabsen kelas ini'; exception when insufficient_privilege then null; end $$;
reset role;
do $$ begin if has_table_privilege('anon', 'public.classes', 'select') or has_table_privilege('anon', 'public.attendance_sessions', 'select') then raise exception 'anon punya hak baca'; end if; end $$;
select 'HADIR JALUR ABSEN: semua uji lulus';
