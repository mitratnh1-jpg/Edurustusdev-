\set ON_ERROR_STOP 1
update edu.meta set v = 0 where k = 'trial_on';
do $$ begin if exists (select 1 from pg_policies where schemaname in ('public', 'sadira') and (coalesce(qual, '') ~ 'auth\.uid\(\)' or coalesce(with_check, '') ~ 'auth\.uid\(\)') and not (coalesce(qual, '') ~* 'select auth\.uid\(\)' or coalesce(with_check, '') ~* 'select auth\.uid\(\)')) then raise exception 'masih ada kebijakan RLS yang memanggil auth.uid() per baris'; end if; end $$;
do $$ begin if (select count(*) from pg_constraint where conname like '%\_len' and conrelid in ('public.journals'::regclass, 'public.students'::regclass)) < 10 then raise exception 'batas panjang teks Hadir belum terpasang'; end if; end $$;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000e1', 'e1@x.id'), ('00000000-0000-0000-0000-0000000000e2', 'e2@x.id') on conflict do nothing;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', false);
insert into public.classes (id, user_id, nama_kelas, mapel) values ('e0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000e1', 'VII A', 'IPA');
insert into public.students (id, user_id, class_id, nama) values ('e0000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000e1', 'e0000000-0000-0000-0000-000000000001', 'Ani');
do $$ begin if (select count(*) from public.students) <> 1 then raise exception 'pemilik tidak melihat murid sendiri'; end if; end $$;
do $$ begin insert into public.students (user_id, class_id, nama) values ('00000000-0000-0000-0000-0000000000e1', 'e0000000-0000-0000-0000-000000000001', repeat('x', 201)); raise exception 'nama murid 201 karakter diterima'; exception when check_violation then null; end $$;
do $$ begin update public.classes set nama_kelas = repeat('k', 121); raise exception 'nama kelas 121 karakter diterima'; exception when check_violation then null; end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', false);
do $$ begin if (select count(*) from public.students) <> 0 or (select count(*) from public.classes) <> 0 then raise exception 'guru lain melihat data guru E1'; end if; end $$;
do $$ begin insert into public.classes (user_id, nama_kelas) values ('00000000-0000-0000-0000-0000000000e1', 'Palsu'); raise exception 'guru E2 menulis atas nama E1'; exception when insufficient_privilege then null; end $$;
do $$ begin perform public.server_edu_report('admin@x.id', 'health', '{}'); raise exception 'guru bisa membaca kesehatan database'; exception when insufficient_privilege then null; end $$;
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
do $$
declare h jsonb := public.server_edu_report('admin@x.id', 'health', '{}');
begin
  if (h ->> 'db_bytes')::bigint <= 0 then raise exception 'ukuran database tidak terbaca'; end if;
  if jsonb_array_length(h -> 'tables') = 0 then raise exception 'tabel terbesar tidak terbaca'; end if;
  if (h ->> 'max_connections')::int <= 0 then raise exception 'batas koneksi tidak terbaca'; end if;
  if (h ->> 'users_total')::int < 2 then raise exception 'jumlah pengguna tidak terbaca'; end if;
end $$;
do $$ begin perform public.server_edu_report('bukan-email', 'health', '{}'); raise exception 'identitas admin tidak valid diterima'; exception when invalid_parameter_value then null; end $$;
do $$ begin if public.server_edu_report('admin@x.id', 'integrity', '{}') is null then raise exception 'aksi integrity lama rusak'; end if; end $$;
select 'KEAMANAN-SKALA: semua lulus';
