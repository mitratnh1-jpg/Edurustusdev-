\set ON_ERROR_STOP 1
create temp table hasil (uji text, ok boolean);
grant all on hasil to authenticated, service_role;
update edu.meta set v = 1 where k in ('trial_on', 'trial_approval');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e1', 'gratis@x.id'),
  ('00000000-0000-0000-0000-0000000000e2', 'guruadmin@x.id'),
  ('00000000-0000-0000-0000-0000000000e3', 'gurubayar@x.id'),
  ('00000000-0000-0000-0000-0000000000e4', 'sekolah@x.id'),
  ('00000000-0000-0000-0000-0000000000e5', 'anggota@x.id'),
  ('00000000-0000-0000-0000-0000000000e6', 'lisensi@x.id'),
  ('00000000-0000-0000-0000-0000000000e7', 'menunggu@x.id');
insert into edu.trial_reviews (user_id, status, actor) values ('00000000-0000-0000-0000-0000000000e1', 'approved', 'admin@rutusdev.com');
insert into edu.subscriptions (user_id, plan_code, starts_at, ends_at, grant_key, actor_email, note) values
  ('00000000-0000-0000-0000-0000000000e2', 'guru', now() - interval '1 day', now() + interval '29 days', 'uji-jenis-guru-admin-01', 'admin@rutusdev.com', 'pilot'),
  ('00000000-0000-0000-0000-0000000000e6', 'lesson', now() - interval '1 day', now() + interval '29 days', 'uji-jenis-lisensi-0001', 'admin@rutusdev.com', 'pilot');
insert into edu.orders (id, reference, user_id, idempotency_key, plan_code, period, months, base_amount, unique_code, total_amount, status, expires_at)
values ('00000000-0000-0000-0000-00000000a0e3', 'EDU-JNS001', '00000000-0000-0000-0000-0000000000e3', 'uji-jenis-order-0001', 'guru', 'year', 12, 249000, 501, 249501, 'paid', now() + interval '1 day');
insert into edu.subscriptions (user_id, plan_code, starts_at, ends_at, order_id) values
  ('00000000-0000-0000-0000-0000000000e3', 'guru', now() - interval '1 day', now() + interval '360 days', '00000000-0000-0000-0000-00000000a0e3');
insert into edu.schools (id, owner_id, name) values ('00000000-0000-0000-0000-00000000500e', '00000000-0000-0000-0000-0000000000e4', 'SMP Jenis');
insert into edu.seats (school_id, user_id) values ('00000000-0000-0000-0000-00000000500e', '00000000-0000-0000-0000-0000000000e5');
insert into edu.subscriptions (school_id, plan_code, starts_at, ends_at, grant_key, actor_email, note) values
  ('00000000-0000-0000-0000-00000000500e', 'school20', now() - interval '1 day', now() + interval '29 days', 'uji-jenis-sekolah-0001', 'admin@rutusdev.com', 'pilot');

insert into hasil select 'PRO Gratis: jenis gratis', edu.user_tier('00000000-0000-0000-0000-0000000000e1') = '{"tier":"gratis","source":"gratis"}';
insert into hasil select 'PRO Guru dari admin: jenis guru, sumber admin', edu.user_tier('00000000-0000-0000-0000-0000000000e2') = '{"tier":"guru","source":"admin"}';
insert into hasil select 'PRO Guru dibayar: jenis guru, sumber bayar', edu.user_tier('00000000-0000-0000-0000-0000000000e3') = '{"tier":"guru","source":"bayar"}';
insert into hasil select 'anggota sekolah: jenis sekolah', edu.user_tier('00000000-0000-0000-0000-0000000000e5') ->> 'tier' = 'sekolah';
insert into hasil select 'lisensi per aplikasi: jenis lisensi', edu.user_tier('00000000-0000-0000-0000-0000000000e6') ->> 'tier' = 'lisensi';
insert into hasil select 'menunggu: tanpa jenis', edu.user_tier('00000000-0000-0000-0000-0000000000e7') ->> 'tier' is null;

set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
insert into hasil select 'daftar: baris punya jenis dan sumber',
  (select r ->> 'tier' = 'guru' and r ->> 'source' = 'admin' from jsonb_array_elements(public.server_edu_users('admin@rutusdev.com', 'list', '{"q":"guruadmin"}') -> 'rows') r);
insert into hasil select 'filter PRO Guru: 2 akun', (public.server_edu_users('admin@rutusdev.com', 'list', '{"state":"guru"}') ->> 'total')::int = 2;
insert into hasil select 'filter PRO Sekolah: 1 akun', (public.server_edu_users('admin@rutusdev.com', 'list', '{"state":"sekolah"}') ->> 'total')::int = 1;
insert into hasil select 'filter lisensi: 1 akun', (public.server_edu_users('admin@rutusdev.com', 'list', '{"state":"lisensi"}') ->> 'total')::int = 1;
insert into hasil select 'filter akses admin: 3 akun', (public.server_edu_users('admin@rutusdev.com', 'list', '{"state":"akses_admin"}') ->> 'total')::int = 3;
insert into hasil select 'hitungan jenis', (select t ->> 'guru' = '2' and t ->> 'sekolah' = '1' and t ->> 'lisensi' = '1' and t ->> 'gratis' = '1' and t ->> 'akses_admin' = '3'
  from (select public.server_edu_users('admin@rutusdev.com', 'list', '{}') -> 'tiers' t) x);
do $$ begin
  perform public.server_edu_users('admin@rutusdev.com', 'list', '{"state":"bebas"}');
  insert into hasil values ('filter asing ditolak', false);
exception when others then insert into hasil values ('filter asing ditolak', sqlerrm like 'Filter tidak valid%');
end $$;
reset role;
do $$ begin
  set local role authenticated;
  perform edu.user_tier('00000000-0000-0000-0000-0000000000e1');
  insert into hasil values ('guru tidak bisa memanggil user_tier', false);
exception when others then insert into hasil values ('guru tidak bisa memanggil user_tier', true);
end $$;
select uji, ok from hasil where not ok or ok is null;
select case when bool_and(coalesce(ok, false)) then 'JENIS PELANGGAN: semua uji lulus (' || count(*) || ')' else 'JENIS PELANGGAN: ADA YANG GAGAL' end from hasil;
