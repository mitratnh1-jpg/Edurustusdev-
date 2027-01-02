\set ON_ERROR_STOP 1
create temp table hasil (uji text, ok boolean);
grant all on hasil to authenticated, anon, service_role;
create function pg_temp.srv(p_aksi text, p_isi jsonb default '{}', p_role text default 'service_role') returns jsonb language plpgsql as $$
declare j jsonb;
begin
  perform set_config('request.jwt.claims', jsonb_build_object('role', p_role)::text, true);
  execute 'set local role ' || p_role;
  j := public.server_edu_keaktifan('admin@x.id', p_aksi, p_isi);
  execute 'reset role';
  return j;
exception when others then
  execute 'reset role';
  return jsonb_build_object('galat', sqlstate);
end $$;
create function pg_temp.id(p text) returns uuid language sql as $$ select id from auth.users where email = p || '@uji.sch.id' $$;
create function pg_temp.kel(p text) returns text language sql as $$ select kelompok from edu.keaktifan() where user_id = pg_temp.id(p) $$;
create function pg_temp.baris(p text, p_hari integer[], p_app text default 'quiz-studio') returns jsonb language sql as $$
  select jsonb_agg(jsonb_build_object('u', pg_temp.id(p), 'h', edu.hari_wib(now()) - x, 'a', p_app)) from unnest(p_hari) x
$$;

insert into auth.users (email, email_confirmed_at, created_at) select x || '@uji.sch.id', now(), now() - interval '60 days' from unnest(array['rajin', 'jarang', 'berhenti', 'kosong', 'hadir', 'tangguh']) x;
insert into auth.users (email, email_confirmed_at, created_at) values ('anyar@uji.sch.id', now(), now()), ('belumsah@uji.sch.id', null, now() - interval '60 days');
insert into edu.accounts (user_id, suspended_at) values (pg_temp.id('tangguh'), now());

insert into hasil select 'guru dan pengunjung tidak bisa memanggil', pg_temp.srv('daftar', '{}', 'authenticated') ->> 'galat' = '42501' and pg_temp.srv('daftar', '{}', 'anon') ->> 'galat' = '42501';
insert into hasil select 'belum dihitung: waktu kosong, alamat ditolak', pg_temp.srv('daftar') ->> 'dihitung' is null and pg_temp.srv('alamat') ? 'galat';

insert into hasil select 'catat kiriman Worker', (pg_temp.srv('catat', jsonb_build_object('rows',
  pg_temp.baris('rajin', array[0, 3, 9, 29]) || pg_temp.baris('jarang', array[2]) || pg_temp.baris('jarang', array[2], 'pustaka') || pg_temp.baris('berhenti', array[30, 200])
  || jsonb_build_array(jsonb_build_object('u', gen_random_uuid(), 'h', current_date, 'a', 'studio'), jsonb_build_object('u', pg_temp.id('kosong'), 'h', current_date, 'a', 'ngawur'),
     jsonb_build_object('u', pg_temp.id('kosong'), 'h', '2099-01-01', 'a', 'studio')))) ->> 'guru')::int = 3;
insert into public.classes (user_id, nama_kelas) select pg_temp.id('hadir'), '7A';
insert into hasil select 'catat kegiatan database cloud', pg_temp.srv('catat', '{"cloud":true,"selesai":true}') ->> 'ok' = 'true';
insert into hasil select 'kegiatan Hadir ikut dihitung', pg_temp.kel('hadir') = 'sesekali'
  and (select apps = '{hadir}' from edu.aktivitas where user_id = pg_temp.id('hadir'));
insert into hasil select 'kelompok benar', pg_temp.kel('rajin') = 'sering' and pg_temp.kel('jarang') = 'sesekali' and pg_temp.kel('berhenti') = 'pasif' and pg_temp.kel('kosong') = 'belum' and pg_temp.kel('anyar') = 'baru';
insert into hasil select 'yang ditangguhkan dan belum konfirmasi email tidak ikut', pg_temp.kel('tangguh') is null and pg_temp.kel('belumsah') is null and (pg_temp.srv('daftar') ->> 'belum_konfirmasi')::int >= 1;
insert into hasil select 'dua aplikasi di hari sama dihitung satu hari', (select hari30 = 1 and apps = '{pustaka,quiz-studio}' from edu.keaktifan() where user_id = pg_temp.id('jarang'));
insert into hasil select 'catat ulang tidak menggandakan', pg_temp.srv('catat', jsonb_build_object('rows', pg_temp.baris('rajin', array[0, 3, 200]), 'cloud', true)) ->> 'ok' = 'true';
insert into hasil select 'hitungan tetap setelah dicatat ulang', (select hari30 = 4 and terakhir = edu.hari_wib(now()) from edu.keaktifan() where user_id = pg_temp.id('rajin'));
insert into hasil select 'catatan harian lama tidak disimpan', not exists (select 1 from edu.aktivitas_hari where hari < current_date - 41);
insert into hasil select 'cari dan jumlah', (select (j ->> 'total')::int = 1 and j -> 'rows' -> 0 ->> 'email' = 'kosong@uji.sch.id' and (j -> 'jumlah' ->> 'sering')::int = 1 from pg_temp.srv('daftar', '{"kelompok":"belum","q":"kosong"}') j);
insert into hasil select 'alamat hanya kelompok yang dipilih', (select (j ->> 'sisa')::int = 1 and j -> 'rows' -> 0 ->> 'email' = 'berhenti@uji.sch.id' from pg_temp.srv('alamat', '{"kelompok":"pasif"}') j);

insert into hasil select 'setelah ditandai tidak dikirimi lagi', pg_temp.srv('tandai', jsonb_build_object('user_ids', jsonb_build_array(pg_temp.id('berhenti')))) ->> 'jumlah' = '1' and pg_temp.srv('alamat', '{"kelompok":"pasif"}') ->> 'sisa' = '0';
insert into hasil select 'tanda bisa dibatalkan', pg_temp.srv('batal', jsonb_build_object('user_ids', jsonb_build_array(pg_temp.id('berhenti')))) ->> 'ok' = 'true' and pg_temp.srv('alamat', '{"kelompok":"pasif"}') ->> 'sisa' = '1';
update edu.email_ajakan set dikirimi_at = now() - interval '31 days';
insert into hasil select 'lewat 30 hari boleh dikirimi lagi', pg_temp.srv('alamat', '{"kelompok":"pasif"}') ->> 'sisa' = '1';
insert into hasil select 'jangan dikirimi dihormati, lalu bisa dibuka', pg_temp.srv('tolak', jsonb_build_object('user_ids', jsonb_build_array(pg_temp.id('berhenti')))) ->> 'ok' = 'true' and pg_temp.srv('alamat', '{"kelompok":"pasif"}') ->> 'sisa' = '0'
  and pg_temp.srv('terima', jsonb_build_object('user_ids', jsonb_build_array(pg_temp.id('berhenti')))) ->> 'ok' = 'true' and pg_temp.srv('alamat', '{"kelompok":"pasif"}') ->> 'sisa' = '1';
insert into edu.trial_reviews (user_id, status, actor, reason) values (pg_temp.id('berhenti'), 'rejected', 'admin@x.id', 'uji') on conflict (user_id) do update set status = 'rejected';
insert into hasil select 'yang ditolak admin tidak diajak', pg_temp.srv('alamat', '{"kelompok":"pasif"}') ->> 'sisa' = '0';
insert into hasil select 'masukan salah ditolak', pg_temp.srv('daftar', '{"kelompok":"x"}') ->> 'galat' = '22023' and pg_temp.srv('tandai', '{"user_ids":[]}') ->> 'galat' = '22023' and pg_temp.srv('hapus') ->> 'galat' = '22023';
delete from auth.users where id = pg_temp.id('rajin');
insert into hasil select 'hapus akun ikut menghapus catatannya', (select count(*) from edu.aktivitas a left join auth.users u on u.id = a.user_id where u.id is null) = 0;

select uji, case when ok then 'lulus' else 'GAGAL' end from hasil;
select case when bool_and(coalesce(ok, false)) then 'SEMUA LULUS' else 'ADA MASALAH' end from hasil;
