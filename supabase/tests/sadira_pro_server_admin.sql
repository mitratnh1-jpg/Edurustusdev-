\set ON_ERROR_STOP 0
insert into auth.users (id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-00000000000b','guru@x','{"display_name":"Guru"}');
set role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated","aal":"aal1"}',false);
select public.register_teacher('Guru A','SD Satu','SD-1','0812','catatan');
\echo '--- guru mencoba server_admin (harus ditolak: permission denied)'
select public.server_admin('x@y.co','overview','{}');
\echo '--- guru memalsukan actor (harus ditolak admin)'
select set_config('sadira.actor_email','x@y.co',false);
select public.admin_overview();
reset role;
set role service_role;
select set_config('request.jwt.claims','{"role":"service_role"}',false);
\echo '--- email tidak valid'
select public.server_admin('bukan-email','summary','{}');
\echo '--- summary'
select public.server_admin('Admin@Rutusdev.com','summary','{}');
select public.server_admin('admin@rutusdev.com','school_save','{"name":"SD Satu","school_code":"sd-1","status":"active"}') ->> 'school_id' as sa \gset
select public.server_admin('admin@rutusdev.com','class_save',json_build_object('school_id',:'sa','class_name','VI A','academic_year','2026/2027','status','active')::jsonb) ->> 'class_id' as ca \gset
select (public.server_admin('admin@rutusdev.com','overview','{}') -> 'registrations' -> 0 ->> 'registration_id') as rid \gset
\echo '--- review dengan kelas berbentuk bukan array'
select public.server_admin('admin@rutusdev.com','review_registration',json_build_object('registration_id',:'rid','decision','approve','school_id',:'sa','class_ids','x')::jsonb);
\echo '--- approve'
select public.server_admin('admin@rutusdev.com','review_registration',json_build_object('registration_id',:'rid','decision','approve','school_id',:'sa','class_ids',json_build_array(:'ca'),'note','ok')::jsonb);
select public.server_admin('admin@rutusdev.com','summary','{}');
select public.server_admin('admin@rutusdev.com','set_account_status','{"user_id":"00000000-0000-0000-0000-00000000000b","status":"suspended"}');
select public.server_admin('admin@rutusdev.com','assign_class',json_build_object('user_id','00000000-0000-0000-0000-00000000000b','class_id',:'ca','assign',false)::jsonb);
select public.server_admin('admin@rutusdev.com','purge_old_data','{"days":30}');
select public.server_admin('admin@rutusdev.com','hapus_semua','{}');
\echo '--- uuid rusak'
select public.server_admin('admin@rutusdev.com','set_account_status','{"user_id":"abc","status":"active"}');
\echo '--- service_role tanpa server_admin langsung admin_overview (tanpa actor -> ditolak)'
select set_config('sadira.actor_email','',false);
select public.admin_overview() is not null;
reset role;
select admin_user_id, actor_email, action, target_type from sadira.admin_audit_logs order by id;
select account_status from sadira.profiles where user_id='00000000-0000-0000-0000-00000000000b';
