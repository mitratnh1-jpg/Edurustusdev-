\set ON_ERROR_STOP 1
\i supabase/migrations/20270107000000_hadir_profil_lengkap.sql
create temp table hasil (uji text, ok boolean);
grant all on hasil to authenticated;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000901', 'satu@x.id'), ('00000000-0000-0000-0000-000000000902', 'dua@x.id');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000901","role":"authenticated"}', false);
insert into public.profiles (id, nama_lengkap, nuptk, phone, mapel_utama, jabatan, bio)
  values ('00000000-0000-0000-0000-000000000901', 'Guru Satu', '1234567890123456', '081200000000', 'IPA', 'Guru kelas', 'Uji')
  on conflict (id) do update set nuptk = excluded.nuptk, phone = excluded.phone, mapel_utama = excluded.mapel_utama, jabatan = excluded.jabatan, bio = excluded.bio;
insert into hasil select 'kolom baru tersimpan dan terbaca pemiliknya', count(*) = 1 from public.profiles where nuptk = '1234567890123456' and phone = '081200000000' and mapel_utama = 'IPA' and jabatan = 'Guru kelas' and bio = 'Uji';
do $$ begin
  update public.profiles set bio = repeat('x', 2001);
  insert into hasil values ('bio terlalu panjang ditolak', false);
exception when check_violation then insert into hasil values ('bio terlalu panjang ditolak', true); end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000902","role":"authenticated"}', false);
insert into hasil select 'guru lain tidak bisa membaca', count(*) = 0 from public.profiles where nuptk is not null;
reset role;
insert into hasil select 'pengunjung tanpa akun tidak punya hak baca', not has_table_privilege('anon', 'public.profiles', 'select');
select case when bool_and(ok) then 'SEMUA LULUS' else 'ADA MASALAH: ' || string_agg(uji, '; ') filter (where not ok) end from hasil;
