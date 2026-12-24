\set ON_ERROR_STOP 1
create temp table hasil (uji text, ok boolean);
grant all on hasil to authenticated, service_role;
update edu.meta set v = 1 where k in ('trial_on', 'trial_approval');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000f1', 'kepsek@x.id'),
  ('00000000-0000-0000-0000-0000000000f2', 'gurulama@x.id'),
  ('00000000-0000-0000-0000-0000000000f4', 'luar@x.id');
insert into edu.schools (id, owner_id, name) values ('00000000-0000-0000-0000-00000000500f', '00000000-0000-0000-0000-0000000000f1', 'SMA Undangan');
insert into edu.seats (school_id, user_id) values ('00000000-0000-0000-0000-00000000500f', '00000000-0000-0000-0000-0000000000f1');
insert into edu.subscriptions (school_id, plan_code, starts_at, ends_at, grant_key, actor_email, note) values
  ('00000000-0000-0000-0000-00000000500f', 'school20', now() - interval '1 day', now() + interval '29 days', 'uji-undangan-sekolah-01', 'admin@rutusdev.com', 'uji');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}', false);
insert into hasil select 'pemilik melihat sekolah yang dikelola', jsonb_array_length(public.edu_me() -> 'schools') = 1;
insert into hasil select 'kapasitas 20 kursi', (public.edu_me() -> 'schools' -> 0 ->> 'capacity')::int = 20;
insert into hasil select 'jawaban undangan sama untuk email terdaftar dan belum terdaftar', public.edu_seat_invite('00000000-0000-0000-0000-00000000500f', 'GuruLama@x.id') = public.edu_seat_invite('00000000-0000-0000-0000-00000000500f', 'gurubaru@x.id');
insert into hasil select 'daftar sekolah tidak membedakan email terdaftar', public.edu_me() -> 'schools' -> 0 -> 'invites' = '["gurulama@x.id", "gurubaru@x.id"]'::jsonb and jsonb_array_length(public.edu_me() -> 'schools' -> 0 -> 'seats') = 1;
insert into hasil select 'undangan ulang dijawab sama', public.edu_seat_invite('00000000-0000-0000-0000-00000000500f', 'gurulama@x.id') = public.edu_seat_invite('00000000-0000-0000-0000-00000000500f', 'gurubaru@x.id');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f4","role":"authenticated"}', false);
do $$ begin
  begin
    perform public.edu_seat_invite('00000000-0000-0000-0000-00000000500f', 'siapa@x.id');
    insert into hasil values ('bukan pemilik tidak bisa mengundang', false);
  exception when others then insert into hasil values ('bukan pemilik tidak bisa mengundang', true);
  end;
end $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f2","role":"authenticated"}', false);
insert into hasil select 'guru terundang PRO aktif begitu membuka Akun, tanpa persetujuan', e ->> 'status' = 'active' and e ->> 'plan' = 'school20' and not (e ? 'trial_pending') and not coalesce((e ->> 'trial')::boolean, false)
  from (select public.edu_me() -> 'entitlement' e) x;
insert into hasil select 'guru terundang tidak bisa mengelola kursi', jsonb_array_length(public.edu_me() -> 'schools') = 0 and jsonb_array_length(public.edu_me() -> 'memberships') = 1;

reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000f3', 'gurubaru@x.id');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f3","role":"authenticated"}', false);
insert into hasil select 'guru baru daftar: undangan diklaim dan PRO aktif', e ->> 'status' = 'active' and e ->> 'plan' = 'school20' and not (e ? 'trial_pending')
  from (select public.edu_me() -> 'entitlement' e) x;
reset role;
insert into hasil select 'undangan terhapus setelah diklaim', not exists (select 1 from edu.invites where email = 'gurubaru@x.id');
insert into hasil select 'kursi terpakai 3', (select count(*) = 3 from edu.seats where school_id = '00000000-0000-0000-0000-00000000500f');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}', false);
select public.edu_seat_remove('00000000-0000-0000-0000-00000000500f', 'gurulama@x.id');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f2","role":"authenticated"}', false);
insert into hasil select 'guru dilepas kehilangan PRO sekolah', coalesce(public.edu_me() -> 'entitlement' ->> 'plan', '') <> 'school20';
reset role;

select uji, ok from hasil;
select case when bool_and(ok) then 'SEKOLAH UNDANGAN LULUS ' || count(*) || '/' || count(*) else 'SEKOLAH UNDANGAN GAGAL' end from hasil;
