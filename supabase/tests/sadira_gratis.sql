\set ON_ERROR_STOP 1
update edu.meta set v = 1 where k = 'sadira_free';
create temp table hasil (uji text, ok boolean);
grant all on hasil to authenticated, service_role;
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
  ('00000000-0000-0000-0000-0000000000d1', 'GuruCoba@x.id', '{"full_name":"Guru Coba"}', '{"provider":"google"}');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated","aal":"aal1"}', false);
select public.register_teacher('Guru Coba', 'SD Coba', 'SD-C', '0812', '') is not null as daftar \gset
reset role;
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
select public.server_admin('admin@rutusdev.com', 'school_save', '{"name":"SD Coba","school_code":"SD-C","status":"active"}') ->> 'school_id' as sc \gset
select public.server_admin('admin@rutusdev.com', 'class_save', json_build_object('school_id', :'sc', 'class_name', 'VI C', 'academic_year', '2026/2027', 'status', 'active')::jsonb) ->> 'class_id' as cc \gset
reset role;
select r.id as rid from sadira.teacher_registrations r where r.user_id = '00000000-0000-0000-0000-0000000000d1' \gset
set role service_role;
select public.server_admin('admin@rutusdev.com', 'review_registration', json_build_object('registration_id', :'rid', 'decision', 'approve', 'school_id', :'sc', 'class_ids', json_build_array(:'cc'))::jsonb) ->> 'ok' as ok \gset
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated","aal":"aal1"}', false);
insert into hasil select 'guru baru punya 1 sesi SADIRA PRO gratis', (b ->> 'free_left')::int = 1 and (b -> 'schools' -> 0 ->> 'balance')::int = 0 from (select public.teacher_billing() b) x;
select set_config('uji.cc', :'cc', false) is not null as ok \gset
create temp table s1 as select public.teacher_session_create(:'cc', (now() at time zone 'Asia/Jakarta')::date, 4, 100, 'gratis-key-00000001') r;
insert into hasil select 'sesi pertama gratis tanpa kuota sekolah', (r ->> 'free')::boolean and r ? 'code' and (r ->> 'free_left')::int = 0 and (r ->> 'balance')::int = 0 from s1;
insert into hasil select 'kunci sama tidak memakai jatah lagi', (r ->> 'replayed')::boolean and (r ->> 'session_id') = (select r ->> 'session_id' from s1)
  from (select public.teacher_session_create(:'cc', (now() at time zone 'Asia/Jakarta')::date, 4, 100, 'gratis-key-00000001') r) x;
do $$ begin
  begin
    perform public.teacher_session_create(current_setting('uji.cc')::uuid,
      (now() at time zone 'Asia/Jakarta')::date, 4, 100, 'gratis-key-00000002');
    insert into hasil values ('sesi kedua butuh kuota berbayar', false);
  exception when others then insert into hasil values ('sesi kedua butuh kuota berbayar', sqlerrm like '%Kuota penggunaan sekolah habis%');
  end;
end $$;
do $$ begin
  begin
    perform count(*) from sadira.free_uses;
    insert into hasil values ('tabel jatah gratis tertutup untuk guru', false);
  exception when others then insert into hasil values ('tabel jatah gratis tertutup untuk guru', true);
  end;
end $$;
do $$ begin
  begin
    perform public.server_edu_users('admin@rutusdev.com', 'list', '{}');
    insert into hasil values ('guru tidak bisa membuka daftar pengguna', false);
  exception when others then insert into hasil values ('guru tidak bisa membuka daftar pengguna', true);
  end;
end $$;
reset role;
insert into hasil select 'ledger sekolah tidak berkurang oleh sesi gratis', not exists (select 1 from sadira.credit_ledger where school_id = :'sc') and (select count(*) from sadira.free_uses where user_id = '00000000-0000-0000-0000-0000000000d1') = 1;
select count(*) as nu from auth.users \gset
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
insert into hasil select 'admin melihat semua pengguna dengan status', (x ->> 'all')::int = :nu and (x ->> 'total')::int = (x ->> 'all')::int
  and jsonb_array_length(x -> 'rows') = least(50, (x ->> 'all')::int) and x -> 'counts' is not null
  from (select public.server_edu_users('admin@rutusdev.com', 'list', '{}') x) y;
insert into hasil select 'cari pengguna: nama, login google, SADIRA, jatah gratis terpakai', (r ->> 'name') = 'Guru Coba' and r ->> 'provider' = 'google' and r ->> 'sadira' = 'active'
  and (r ->> 'sadira_free_used')::int = 1 and r ->> 'email' = 'gurucoba@x.id' and r ? 'state'
  from (select public.server_edu_users('admin@rutusdev.com', 'list', '{"q":"guru coba"}') -> 'rows' -> 0 r) x;
insert into hasil select 'filter pengguna SADIRA', exists (select 1 from jsonb_array_elements(public.server_edu_users('admin@rutusdev.com', 'list', '{"state":"sadira"}') -> 'rows') r where r ->> 'email' = 'gurucoba@x.id');
insert into hasil select 'filter status cocok', not exists (select 1 from jsonb_array_elements(public.server_edu_users('admin@rutusdev.com', 'list', '{"state":"pending"}') -> 'rows') r where r ->> 'state' <> 'pending');
insert into hasil select 'ekspor semua pengguna', jsonb_array_length(public.server_edu_users('admin@rutusdev.com', 'export', '{}')) = :nu;
do $$ begin
  begin
    perform public.server_edu_users('admin@rutusdev.com', 'list', '{"state":"semua; drop"}');
    insert into hasil values ('filter tidak dikenal ditolak', false);
  exception when others then insert into hasil values ('filter tidak dikenal ditolak', sqlerrm like '%Filter tidak valid%');
  end;
  begin
    perform public.server_edu_users('bukan-email', 'list', '{}');
    insert into hasil values ('identitas admin wajib email', false);
  exception when others then insert into hasil values ('identitas admin wajib email', sqlerrm like '%Identitas admin%');
  end;
end $$;
reset role;
select uji, ok from hasil where not ok or ok is null;
select case when bool_and(coalesce(ok, false)) then 'SADIRA GRATIS & PENGGUNA: semua uji lulus (' || count(*) || ')' else 'SADIRA GRATIS & PENGGUNA: ADA YANG GAGAL' end from hasil;
