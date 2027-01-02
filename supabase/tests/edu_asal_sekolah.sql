\set ON_ERROR_STOP 1
create temp table hasil (uji text, ok boolean);
grant all on hasil to authenticated, anon, service_role;
update edu.meta set v = 1 where k in ('trial_on', 'trial_approval');
insert into hasil select 'bawaan: otomatis menyala, 50 per hari', (select v from edu.meta where k = 'trial_school_auto') = 1 and (select v from edu.meta where k = 'trial_school_day') = 50;

create function pg_temp.daftar(p_email text, p_sah boolean default true) returns uuid language sql as $$
  insert into auth.users (email, email_confirmed_at) values (p_email, case when p_sah then now() end) returning id
$$;
create function pg_temp.akses(p_email text) returns text language sql as $$
  select case when (e ->> 'minta_sekolah')::boolean then 'isi sekolah' when e ? 'trial_pending' then 'menunggu' when e ? 'trial_rejected' then 'ditolak' else coalesce(e ->> 'plan', e ->> 'status') end
  from (select edu.entitlement(id) e from auth.users where email = p_email) x
$$;
create function pg_temp.isi(p_email text, p_sekolah text) returns text language plpgsql as $$
declare e jsonb;
begin
  perform set_config('request.jwt.claims', jsonb_build_object('role', 'authenticated', 'sub', (select id from auth.users where email = p_email))::text, true);
  execute 'set local role authenticated';
  e := public.edu_isi_sekolah(p_sekolah);
  execute 'reset role';
  return coalesce(e ->> 'plan', case when e ? 'trial_pending' then 'menunggu' else e ->> 'status' end);
exception when others then
  execute 'reset role';
  return sqlstate;
end $$;

select pg_temp.daftar(x || '@gmail.com') from unnest(array['satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh']) x;
select pg_temp.daftar('belum@gmail.com', false), pg_temp.daftar('uji@smauji.sch.id');

insert into hasil select 'Gmail: diminta mengisi sekolah', pg_temp.akses('satu@gmail.com') = 'isi sekolah';
insert into hasil select 'sch.id: langsung aktif tanpa diminta', pg_temp.akses('uji@smauji.sch.id') = 'trial';
insert into hasil select 'nama sekolah ditolak: ' || coalesce(nullif(x, ''), '(kosong)'), pg_temp.isi('satu@gmail.com', x) = '22023'
  from unnest(array['', '   ', 'SMP', '12345678', 'aaaaaaaa', 'SMP <b>Uji</b>', 'https://contoh.com', 'uji@contoh.com', repeat('SMP Uji ', 20)]) x;
insert into hasil select 'isian ditolak tidak tersimpan', not exists (select 1 from edu.asal_sekolah);
insert into hasil select 'isian benar langsung aktif', pg_temp.isi('satu@gmail.com', E'  SMP   Negeri 1\nUji ') = 'trial' and pg_temp.akses('satu@gmail.com') = 'trial';
insert into hasil select 'spasi dirapikan', (select sekolah = 'SMP Negeri 1 Uji' and aktif_at is not null from edu.asal_sekolah);
insert into hasil select 'tercatat di audit', exists (select 1 from edu.audit where action = 'trial_approve' and actor = 'otomatis' and detail ->> 'reason' = 'Nama sekolah diisi guru');
insert into hasil select 'setelah aktif nama tidak berubah lagi', pg_temp.isi('satu@gmail.com', 'SMA Lain Uji') = 'trial' and (select sekolah = 'SMP Negeri 1 Uji' from edu.asal_sekolah);
insert into hasil select 'email belum diverifikasi ditolak', pg_temp.isi('belum@gmail.com', 'SMP Negeri 1 Uji') = '42501';
insert into hasil select 'tanpa masuk ditolak', pg_temp.isi('tidakada@gmail.com', 'SMP Negeri 1 Uji') = '42501';

insert into edu.trial_reviews (user_id, status, actor, reason) select id, 'rejected', 'admin@x.id', 'uji' from auth.users where email = 'dua@gmail.com';
insert into hasil select 'yang ditolak admin tidak bisa aktif sendiri', pg_temp.isi('dua@gmail.com', 'SMP Negeri 2 Uji') = 'none' and pg_temp.akses('dua@gmail.com') = 'ditolak';
insert into edu.accounts (user_id, suspended_at) select id, now() from auth.users where email = 'tiga@gmail.com';
insert into hasil select 'yang ditangguhkan tidak bisa aktif sendiri', pg_temp.isi('tiga@gmail.com', 'SMP Negeri 3 Uji') = 'none' and not exists (select 1 from edu.trial_reviews r join auth.users u on u.id = r.user_id where u.email = 'tiga@gmail.com');

update edu.meta set v = 1 where k = 'trial_school_day';
insert into hasil select 'jatah harian habis: masuk antrean admin', pg_temp.isi('empat@gmail.com', 'SMP Negeri 4 Uji') = 'menunggu' and pg_temp.akses('empat@gmail.com') = 'menunggu';
update edu.asal_sekolah set aktif_at = now() - interval '1 day' where aktif_at is not null;
insert into hasil select 'hari berikutnya jatah terisi lagi', pg_temp.isi('lima@gmail.com', 'SMP Negeri 5 Uji') = 'trial';

create function pg_temp.admin(p_aksi text, p_isi jsonb default '{}') returns jsonb language plpgsql as $$
declare j jsonb;
begin
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  execute 'set local role service_role';
  j := public.server_edu_trial('admin@x.id', p_aksi, p_isi);
  execute 'reset role';
  return j;
exception when others then
  execute 'reset role';
  return jsonb_build_object('galat', sqlstate);
end $$;
insert into hasil select 'antrean admin hanya yang sudah mengisi, dengan nama sekolah', jsonb_array_length(j) = 1 and j -> 0 ->> 'email' = 'empat@gmail.com' and j -> 0 ->> 'sekolah' = 'SMP Negeri 4 Uji' from (select pg_temp.admin('pending') -> 'users' j) x;
insert into hasil select 'angka admin cocok', (s ->> 'pending')::int = 1 and (s ->> 'tanpa_sekolah')::int = 2 and (s ->> 'sekolah_hari_ini')::int = 1 and (s ->> 'unverified')::int = 1 from (select pg_temp.admin('stats') s) x;
insert into hasil select 'baris pengguna memuat sekolah', edu.user_row(id) ->> 'sekolah' = 'SMP Negeri 1 Uji' and (edu.user_row(id) ->> 'verified')::boolean from auth.users where email = 'satu@gmail.com';
insert into hasil select 'saklar hanya 0 atau 1', pg_temp.admin('cfg_set', '{"key":"trial_school_auto","value":2,"reason":"uji saklar"}') ->> 'galat' = '22023';
insert into hasil select 'saklar dimatikan admin', (pg_temp.admin('cfg_set', '{"key":"trial_school_auto","value":0,"reason":"uji saklar"}') ->> 'ok')::boolean;
update edu.meta set v = 50 where k = 'trial_school_day';
insert into hasil select 'mode manual: isian tersimpan, menunggu admin', pg_temp.isi('enam@gmail.com', 'SMP Negeri 6 Uji') = 'menunggu';
insert into hasil select 'mode manual: semua yang menunggu tampil', jsonb_array_length(pg_temp.admin('pending') -> 'users') = 3;
insert into hasil select 'admin menyetujui dari antrean', (pg_temp.admin('approve', jsonb_build_object('user_id', id)) ->> 'ok')::boolean and pg_temp.akses('enam@gmail.com') = 'trial' from auth.users where email = 'enam@gmail.com';

select set_config('request.jwt.claims', '{"role":"authenticated"}', false);
set role authenticated;
do $$ begin perform 1 from edu.asal_sekolah; insert into hasil values ('guru tidak bisa membaca daftar sekolah', false);
exception when insufficient_privilege then insert into hasil values ('guru tidak bisa membaca daftar sekolah', true); end $$;
reset role;
set role anon;
do $$ begin perform public.edu_isi_sekolah('SMP Negeri 1 Uji'); insert into hasil values ('tanpa akun tidak bisa memanggil', false);
exception when insufficient_privilege then insert into hasil values ('tanpa akun tidak bisa memanggil', true); end $$;
reset role;
delete from auth.users where email = 'satu@gmail.com';
insert into hasil select 'akun dihapus: nama sekolah ikut terhapus', not exists (select 1 from edu.asal_sekolah where sekolah = 'SMP Negeri 1 Uji');
\ir ../migrations/20270115000000_edu_asal_sekolah.sql
insert into hasil select 'pasang ulang tidak mengubah pengaturan admin', (select v from edu.meta where k = 'trial_school_auto') = 0;

select uji, ok from hasil;
select case when bool_and(ok) then 'ASAL SEKOLAH LULUS ' || count(*) else 'ADA MASALAH: ' || string_agg(uji, '; ') filter (where not ok or ok is null) end from hasil;
