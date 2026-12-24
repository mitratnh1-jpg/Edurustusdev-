\set ON_ERROR_STOP 1
create temp table hasil (uji text, ok boolean);
grant all on hasil to anon, authenticated, service_role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'sesi@x.id'), ('00000000-0000-0000-0000-0000000000a2', 'lain@x.id');
insert into auth.sessions (id, user_id) values ('00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-0000000000a1');

create function pg_temp.ditolak(c text) returns boolean language plpgsql as $$
begin
  perform set_config('request.jwt.claims', c, true);
  perform public.periksa_sesi();
  return false;
exception when sqlstate 'PGRST' then
  return (sqlerrm::jsonb ->> 'message') = 'Sesi berakhir. Silakan masuk lagi.';
end $$;

set role authenticated;
insert into hasil select 'sesi yang masih ada diterima', not pg_temp.ditolak('{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","session_id":"00000000-0000-0000-0000-00000000d001"}');
insert into hasil select 'sesi yang sudah keluar ditolak', pg_temp.ditolak('{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","session_id":"00000000-0000-0000-0000-00000000d009"}');
insert into hasil select 'token tanpa id sesi tidak diganggu', not pg_temp.ditolak('{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}');
set role anon;
insert into hasil select 'pengunjung tanpa akun tidak diganggu', not pg_temp.ditolak('{"role":"anon"}') and not pg_temp.ditolak('');
set role service_role;
insert into hasil select 'server tidak diganggu', not pg_temp.ditolak('{"role":"service_role"}');
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
insert into hasil select 'server: sesi milik akun aktif', (public.server_sesi('sistem@rutusdev.com', 'cek', '{"user_id":"00000000-0000-0000-0000-0000000000a1","session_id":"00000000-0000-0000-0000-00000000d001"}') ->> 'aktif')::boolean;
insert into hasil select 'server: sesi orang lain tidak aktif', not (public.server_sesi('sistem@rutusdev.com', 'cek', '{"user_id":"00000000-0000-0000-0000-0000000000a2","session_id":"00000000-0000-0000-0000-00000000d001"}') ->> 'aktif')::boolean;
reset role;
delete from auth.sessions where user_id = '00000000-0000-0000-0000-0000000000a1';
set role service_role;
insert into hasil select 'server: sesudah keluar tidak aktif', not (public.server_sesi('sistem@rutusdev.com', 'cek', '{"user_id":"00000000-0000-0000-0000-0000000000a1","session_id":"00000000-0000-0000-0000-00000000d001"}') ->> 'aktif')::boolean;
reset role;
insert into hasil select 'guru tidak bisa memanggil pemeriksaan server', not has_function_privilege('authenticated', 'public.server_sesi(text, text, jsonb)', 'execute') and not has_function_privilege('anon', 'public.server_sesi(text, text, jsonb)', 'execute');

select uji, ok from hasil;
select case when bool_and(ok) then 'SESI KELUAR LULUS ' || count(*) else 'ADA MASALAH: ' || string_agg(uji, '; ') filter (where not ok or ok is null) end from hasil;
