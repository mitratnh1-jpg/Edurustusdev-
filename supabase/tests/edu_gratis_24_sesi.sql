\set ON_ERROR_STOP 1
do $$ begin if (select v from edu.meta where k = 'trial_month_attendance_sessions') <> 24 then raise exception 'batas sesi PRO Gratis bukan 24'; end if; end $$;
update edu.meta set v = 35 where k = 'trial_month_attendance_sessions';
\i supabase/migrations/20270112000000_edu_gratis_24_sesi.sql
do $$ begin if (select v from edu.meta where k = 'trial_month_attendance_sessions') <> 35 then raise exception 'angka yang sudah diubah admin tertimpa'; end if; end $$;
update edu.meta set v = 20 where k = 'trial_month_attendance_sessions';
\i supabase/migrations/20270112000000_edu_gratis_24_sesi.sql
\i supabase/migrations/20270112000000_edu_gratis_24_sesi.sql
update edu.meta set v = 1 where k = 'trial_on';
update edu.meta set v = 0 where k = 'trial_approval';
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000b24', 'b24@x.id');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000b24","role":"authenticated"}', false);
insert into public.classes (id, user_id, nama_kelas, jalur) values ('b0000000-0000-0000-0000-000000000024', '00000000-0000-0000-0000-000000000b24', 'VII A', '{mapel,harian,bk}');
insert into public.attendance_sessions (user_id, class_id, tanggal, jalur)
  select '00000000-0000-0000-0000-000000000b24', 'b0000000-0000-0000-0000-000000000024', date '2026-12-01' + g, (array['mapel', 'harian', 'bk'])[1 + g % 3] from generate_series(1, 24) g;
do $$ begin if (public.edu_me() -> 'trial' ->> 'attendance_sessions')::int <> 24 then raise exception 'ketiga jalur tidak dihitung bersama'; end if; end $$;
do $$ begin
  insert into public.attendance_sessions (user_id, class_id, tanggal, jalur) values ('00000000-0000-0000-0000-000000000b24', 'b0000000-0000-0000-0000-000000000024', '2026-12-30', 'harian');
  raise exception 'sesi ke-25 diterima';
exception when others then if sqlerrm not like 'Batas PRO Gratis 24 sesi presensi per bulan%' then raise; end if; end $$;
reset role;
select 'EDU GRATIS 24 SESI: semua uji lulus';
