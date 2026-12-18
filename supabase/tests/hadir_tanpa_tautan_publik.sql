\set ON_ERROR_STOP 1
update edu.meta set v = 0 where k = 'trial_on';
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'a@x.id');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', false);
insert into public.classes (id, user_id, nama_kelas, mapel) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'VII A', 'IPA');
insert into public.students (id, user_id, class_id, nama) values ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', 'Budi');
create temp table t as select public.hadir_share_create('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', array['absen','nilai'], 30) as j;
reset role;
grant select on t to anon;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
do $$ begin if public.get_public_share((select j->>'token' from t)) is null then raise exception 'tautan uji harus terbuka sebelum migrasi'; end if; end $$;
reset role;
\ir ../migrations/20270101000004_hadir_tanpa_tautan_publik.sql
\ir ../migrations/20270101000004_hadir_tanpa_tautan_publik.sql
do $$ begin
  if to_regclass('public.public_shares') is not null then raise exception 'tabel tautan masih ada'; end if;
  if to_regprocedure('public.get_public_share(text)') is not null then raise exception 'fungsi buka tautan masih ada'; end if;
  if to_regprocedure('public.hadir_share_create(uuid,uuid,text[],integer)') is not null then raise exception 'fungsi buat tautan masih ada'; end if;
end $$;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
do $$ begin perform public.get_public_share((select j->>'token' from t)); raise exception 'tautan lama masih terbuka'; exception when undefined_function then null; end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', false);
do $$ begin perform public.hadir_share_create('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', array['absen'], 7); raise exception 'tautan baru masih bisa dibuat'; exception when undefined_function then null; end $$;
do $$ begin if (select count(*) from public.students) <> 1 then raise exception 'data murid ikut terhapus'; end if; end $$;
reset role;
select 'HADIR TANPA TAUTAN PUBLIK: semua uji lulus';
