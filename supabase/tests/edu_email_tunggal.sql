\set ON_ERROR_STOP 1
create temp table hasil (uji text, ok boolean);
grant all on hasil to authenticated, service_role;
update edu.meta set v = 1 where k in ('trial_on', 'trial_approval');
update edu.meta set v = 0 where k = 'trial_school_auto';

create function pg_temp.daftar(p_email text, p_sah boolean default true) returns text language plpgsql as $$
begin
  insert into auth.users (email, email_confirmed_at) values (p_email, case when p_sah then now() end);
  return 'masuk';
exception when insufficient_privilege then return 'tolak';
end $$;
create function pg_temp.sahkan(p_email text) returns text language plpgsql as $$
begin
  update auth.users set email_confirmed_at = now() where email = p_email;
  return 'masuk';
exception when insufficient_privilege then return 'tolak';
end $$;
create function pg_temp.akses(p_email text) returns text language sql as $$
  select case when e ? 'trial_pending' then 'menunggu' when e ? 'trial_rejected' then 'ditolak' else e ->> 'status' end
  from (select edu.entitlement(id) e from auth.users where email = p_email) x
$$;

insert into hasil select 'email langsung aktif: ' || e, pg_temp.daftar(e) = 'masuk' and pg_temp.akses(e) = 'active'
  from unnest(array['bu.uji@guru.sma.belajar.id', 'admin.uji@admin.smp.belajar.id', 'uji@belajar.id', 'Pak.Uji@Guru.SD.Belajar.id', 'uji@smauji.sch.id', 'uji@guru.smpuji.sch.id']) e;
insert into hasil select 'email menunggu admin: ' || e, pg_temp.daftar(e) = 'masuk' and pg_temp.akses(e) = 'menunggu'
  from unnest(array['uji@gmail.com', 'uji@yahoo.com', 'uji@palsubelajar.id', 'uji@belajar.id.com', 'uji@belajar.id.palsu.net', 'uji@sch.id', 'uji@palsusch.id', 'belajar.id@contoh.com', 'uji@kampus.ac.id']) e;
insert into hasil select 'alasan belajar.id tercatat', exists (select 1 from edu.audit a join auth.users u on u.id = a.user_id where u.email = 'bu.uji@guru.sma.belajar.id' and a.action = 'trial_approve' and a.actor = 'otomatis' and a.detail ->> 'reason' = 'Email belajar.id terverifikasi');
insert into hasil select 'alasan sch.id tetap', exists (select 1 from edu.trial_reviews r join auth.users u on u.id = r.user_id where u.email = 'uji@smauji.sch.id' and r.reason = 'Email sekolah sch.id terverifikasi');

insert into hasil select 'belajar.id belum diverifikasi: belum aktif', pg_temp.daftar('belum@guru.smk.belajar.id', false) = 'masuk' and pg_temp.akses('belum@guru.smk.belajar.id') = 'menunggu';
insert into hasil select 'belajar.id aktif begitu diverifikasi', pg_temp.sahkan('belum@guru.smk.belajar.id') = 'masuk' and pg_temp.akses('belum@guru.smk.belajar.id') = 'active';

insert into hasil select 'ganda ditolak: ' || e, pg_temp.daftar(e) = 'tolak' and not exists (select 1 from auth.users where email = e)
  from unnest(array['u.j.i@gmail.com', 'uji+dua@gmail.com', 'UJI@googlemail.com', 'uji+1@smauji.sch.id', 'bu.uji+lain@guru.sma.belajar.id']) e;
insert into hasil select 'bukan ganda: ' || e, pg_temp.daftar(e) = 'masuk'
  from unnest(array['uji2@gmail.com', 'uji@guru.sma.belajar.id', 'buuji@guru.sma.belajar.id', 'uji@smalain.sch.id']) e;

insert into hasil select 'alias belum diverifikasi tidak mengunci pemilik asli', pg_temp.daftar('korban+x@gmail.com', false) = 'masuk' and pg_temp.daftar('korban@gmail.com') = 'masuk';
insert into hasil select 'alias tidak bisa diverifikasi setelah pemilik asli terdaftar', pg_temp.sahkan('korban+x@gmail.com') = 'tolak' and (select email_confirmed_at is null from auth.users where email = 'korban+x@gmail.com');

do $$ begin update auth.users set email = 'kor.ban@gmail.com' where email = 'uji2@gmail.com'; insert into hasil values ('ganti email ke milik akun lain ditolak', false);
exception when insufficient_privilege then insert into hasil values ('ganti email ke milik akun lain ditolak', true); end $$;
update auth.users set email = 'pindah@gmail.com' where email = 'uji@smalain.sch.id';
insert into hasil select 'email lama tidak bisa dipakai membuat akun kedua', pg_temp.daftar('uji@smalain.sch.id') = 'tolak';
update auth.users set email = 'uji@smalain.sch.id' where email = 'pindah@gmail.com';
insert into hasil select 'pemilik bisa kembali ke email lamanya', exists (select 1 from auth.users where email = 'uji@smalain.sch.id');
update auth.users set last_sign_in_at = now(), email = email, email_confirmed_at = email_confirmed_at where email = 'uji@gmail.com';
insert into hasil select 'masuk ulang tidak terganggu', (select last_sign_in_at is not null from auth.users where email = 'uji@gmail.com');
delete from auth.users where email = 'uji2@gmail.com';
insert into hasil select 'akun dihapus: emailnya bisa mendaftar lagi', pg_temp.daftar('uji2@gmail.com') = 'masuk';
insert into edu.trial_reviews (user_id, status, actor, reason) select id, 'rejected', 'admin@x.id', 'uji' from auth.users where email = 'uji@yahoo.com';
update auth.users set email = 'ditolak@guru.sd.belajar.id' where email = 'uji@yahoo.com';
insert into hasil select 'yang ditolak tetap ditolak walau pindah ke belajar.id', pg_temp.akses('ditolak@guru.sd.belajar.id') = 'ditolak';

select set_config('request.jwt.claims', '{"role":"service_role"}', false);
set role service_role;
create temp table antre as select x ->> 'email' as email from jsonb_array_elements(public.server_edu_trial('admin@x.id', 'pending', '{}') -> 'users') x;
create temp table angka as select public.server_edu_trial('admin@x.id', 'stats', '{}') s;
reset role;
insert into hasil select 'antrean admin: email lain ada, email sekolah dan belajar.id tidak', exists (select 1 from antre where email = 'uji@gmail.com') and not exists (select 1 from antre where email ~ '[@.]belajar\.id$' or email = 'uji@smauji.sch.id');
insert into hasil select 'antrean admin: yang belum verifikasi tidak masuk', not exists (select 1 from antre where email = 'korban+x@gmail.com');
insert into hasil select 'antrean admin: tidak ada inbox yang sama dua kali', count(*) = count(distinct edu.email_sidik(email)) and count(*) > 0 from antre;
insert into hasil select 'angka menunggu sama dengan antrean', (s ->> 'pending')::int = (select count(*) from antre) and (s ->> 'unverified')::int = 1 from angka;

set role authenticated;
do $$ begin perform 1 from edu.email_pemilik; insert into hasil values ('guru tidak bisa membaca daftar email', false);
exception when insufficient_privilege then insert into hasil values ('guru tidak bisa membaca daftar email', true); end $$;
reset role;
insert into hasil select 'hanya sidik yang disimpan', not exists (select 1 from edu.email_pemilik where sidik like '%@%') and count(*) > 0 from edu.email_pemilik;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c1', 'lama@guru.sma.belajar.id');
alter table auth.users disable trigger user;
update auth.users set email_confirmed_at = now() where email = 'lama@guru.sma.belajar.id';
insert into auth.users (email, email_confirmed_at, created_at) values ('ganda.lama@gmail.com', now(), now() - interval '9 days'), ('gandalama@gmail.com', now(), now() - interval '2 days');
alter table auth.users enable trigger user;
\ir ../migrations/20270114000000_edu_email_tunggal.sql
insert into hasil select 'pasang ulang: akun belajar.id lama ikut aktif', pg_temp.akses('lama@guru.sma.belajar.id') = 'active';
insert into hasil select 'pasang ulang: ganda lama tidak menggagalkan, akun tertua jadi pemilik', (select u.email from edu.email_pemilik p join auth.users u on u.id = p.user_id where p.sidik = edu.email_sidik('gandalama@gmail.com')) = 'ganda.lama@gmail.com';

select uji, ok from hasil;
select case when bool_and(ok) then 'EMAIL TUNGGAL LULUS ' || count(*) else 'ADA MASALAH: ' || string_agg(uji, '; ') filter (where not ok or ok is null) end from hasil;
