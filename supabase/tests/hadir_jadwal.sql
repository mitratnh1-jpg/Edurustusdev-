\set ON_ERROR_STOP 1
update edu.meta set v = 0 where k = 'trial_on';
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c1', 'c1@x.id'), ('00000000-0000-0000-0000-0000000000c2', 'c2@x.id') on conflict do nothing;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.classes (id, user_id, nama_kelas, mapel) values ('c0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000c1', 'VIII B', 'Matematika');
insert into public.teaching_schedules (id, class_id, hari, jam_mulai, jam_selesai, kelas, mapel) values
  ('d0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 1, '07:00', '08:20', ' VIII B ', 'Matematika'),
  ('d0000000-0000-0000-0000-000000000002', null, 3, '09:00', '10:20', 'IX A', 'Matematika');
do $$ begin if (select count(*) from public.teaching_schedules) <> 2 then raise exception 'jadwal guru C1 tidak tersimpan'; end if; end $$;
do $$ begin if (select kelas from public.teaching_schedules where id = 'd0000000-0000-0000-0000-000000000001') <> 'VIII B' then raise exception 'teks jadwal harus dirapikan'; end if; end $$;
do $$ begin if (select user_id from public.teaching_schedules limit 1) <> '00000000-0000-0000-0000-0000000000c1' then raise exception 'user_id bawaan harus auth.uid()'; end if; end $$;
do $$ begin insert into public.teaching_schedules (hari, jam_mulai, jam_selesai) values (2, '10:00', '09:00'); raise exception 'jam selesai sebelum mulai diterima'; exception when check_violation then null; end $$;
do $$ begin insert into public.teaching_schedules (hari, jam_mulai, jam_selesai) values (8, '07:00', '08:00'); raise exception 'hari 8 diterima'; exception when check_violation then null; end $$;
do $$ begin insert into public.teaching_schedules (hari, jam_mulai, jam_selesai, mapel) values (2, '07:00', '08:00', repeat('x', 121)); raise exception 'mapel terlalu panjang diterima'; exception when check_violation then null; end $$;
do $$ begin insert into public.teaching_schedules (user_id, hari, jam_mulai, jam_selesai) values ('00000000-0000-0000-0000-0000000000c2', 2, '07:00', '08:00'); raise exception 'C1 menulis jadwal atas nama C2'; exception when insufficient_privilege then null; end $$;
update public.teaching_schedules set user_id = '00000000-0000-0000-0000-0000000000c2' where id = 'd0000000-0000-0000-0000-000000000002';
do $$ begin if (select user_id from public.teaching_schedules where id = 'd0000000-0000-0000-0000-000000000002') <> '00000000-0000-0000-0000-0000000000c1' then raise exception 'pemilik jadwal bisa dipindah'; end if; end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
do $$ begin if (select count(*) from public.teaching_schedules) <> 0 then raise exception 'C2 melihat jadwal C1'; end if; end $$;
do $$ begin update public.teaching_schedules set mapel = 'x'; if found then raise exception 'C2 mengubah jadwal C1'; end if; end $$;
do $$ begin delete from public.teaching_schedules; if found then raise exception 'C2 menghapus jadwal C1'; end if; end $$;
do $$ begin insert into public.teaching_schedules (class_id, hari, jam_mulai, jam_selesai) values ('c0000000-0000-0000-0000-000000000001', 1, '07:00', '08:00'); raise exception 'C2 menautkan kelas C1'; exception when insufficient_privilege then null; end $$;
insert into public.teaching_schedules (hari, jam_mulai, jam_selesai) select 1 + (g % 6), make_time(6 + g / 10, (g % 10) * 5, 0), make_time(6 + g / 10, (g % 10) * 5 + 4, 0) from generate_series(0, 99) g;
do $$ begin insert into public.teaching_schedules (hari, jam_mulai, jam_selesai) values (1, '20:00', '21:00'); raise exception 'baris ke-101 diterima'; exception when raise_exception then null; end $$;
reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
do $$ begin perform 1 from public.teaching_schedules; raise exception 'anon membaca jadwal'; exception when insufficient_privilege then null; end $$;
reset role;
delete from public.classes where id = 'c0000000-0000-0000-0000-000000000001';
do $$ begin if (select class_id from public.teaching_schedules where id = 'd0000000-0000-0000-0000-000000000001') is not null then raise exception 'hapus kelas harus melepas tautan jadwal'; end if; end $$;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000c1';
do $$ begin if exists (select 1 from public.teaching_schedules where user_id = '00000000-0000-0000-0000-0000000000c1') then raise exception 'hapus akun harus menghapus jadwal'; end if; end $$;
select 'HADIR JADWAL: semua uji lulus';
