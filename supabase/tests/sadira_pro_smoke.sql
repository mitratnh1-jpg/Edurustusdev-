\set ON_ERROR_STOP 0
insert into auth.users (id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a','admin@x','{"display_name":"Admin"}'),
 ('00000000-0000-0000-0000-00000000000b','guruA@x','{"display_name":"Guru <A>"}'),
 ('00000000-0000-0000-0000-00000000000c','guruB@x','{}');
update sadira.profiles set role='super_admin', account_status='active' where user_id='00000000-0000-0000-0000-00000000000a';
select user_id, display_name, role, account_status from sadira.profiles order by 1;

set role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-00000000000b","aal":"aal1"}',false);
select public.register_teacher('Guru A','SD Satu','SD-1','0812','catatan');
select public.my_profile();
select public.teacher_dashboard();
select * from sadira.profiles;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-00000000000a","aal":"aal1"}',false);
select public.admin_overview();
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-00000000000a","aal":"aal2"}',false);
select public.admin_school_save(null,'SD Satu','SD-1','active') ->> 'school_id' as sa \gset
select public.admin_school_save(null,'SD Dua','SD-2','active') ->> 'school_id' as sb \gset
select public.admin_class_save(null,:'sa','VI A','2026/2027','active') ->> 'class_id' as ca \gset
select public.admin_class_save(null,:'sb','VI B','2026/2027','active') ->> 'class_id' as cb \gset
select public.admin_overview() -> 'registrations';
select (public.admin_overview() -> 'registrations' -> 0 ->> 'registration_id') as rid \gset
select public.admin_review_registration(:'rid','approve',:'sa',array[:'cb']::uuid[],'x');
select public.admin_review_registration(:'rid','approve',:'sa',array[:'ca']::uuid[],'ok');
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-00000000000b","aal":"aal1"}',false);
select public.teacher_dashboard();
reset role;
insert into sadira.credit_ledger (school_id, delta, kind, grant_key, note) values (:'sa', 5, 'grant', 'smoke-grant-0000001', 'uji');
set role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-00000000000b","aal":"aal1"}',false);
select public.teacher_session_create(:'cb', (now() at time zone 'Asia/Jakarta')::date, 6, 100, 'smoke-sesi-0000001');
select public.teacher_session_create(:'ca', (now() at time zone 'Asia/Jakarta')::date, 6, 3, 'smoke-sesi-0000002') as cr \gset
select (:'cr'::jsonb ->> 'session_id') as sid, (:'cr'::jsonb ->> 'code') as code \gset
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-00000000000c"}',false);
select public.teacher_session_detail(:'sid');
select public.teacher_call_next(:'sid');
select public.admin_overview();
reset role; set role anon;
select set_config('request.jwt.claims','',false);
select set_config('request.headers','{"x-forwarded-for":"1.2.3.4"}',false);
select public.public_session_info(:'sid','WRONG');
select public.public_session_info(:'sid', lower(:'code'));
select public.public_ticket_create(:'sid', :'code', 'Bu <Ani>', false, null);
select public.public_ticket_create(:'sid', :'code', 'Bu <Ani>', true, 'devicekey-aaaaaaaaaaaa') as t1 \gset
select public.public_ticket_create(:'sid', :'code', 'x', true, 'devicekey-aaaaaaaaaaaa');
select public.public_ticket_create(:'sid', :'code', 'Pak Wali', true, 'devicekey-bbbbbbbbbbbb') as t2 \gset
select public.public_ticket_create(:'sid', :'code', 'Bu Wali', true, null);
select public.public_ticket_create(:'sid', :'code', 'Bu Wali Dua', true, null);
select public.public_ticket_status(:'t2'::jsonb->>'token');
select public.public_ticket_status('abc');
select * from sadira.queue_tickets;
select public.teacher_dashboard();
reset role; set role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-00000000000b"}',false);
select public.teacher_call_next(:'sid');
select public.teacher_call_next(:'sid');
select public.teacher_session_detail(:'sid');
select (public.teacher_session_detail(:'sid') -> 'tickets' -> 0 ->> 'ticket_id') as tk1 \gset
select public.teacher_update_ticket(:'tk1','serving');
select public.teacher_update_ticket(:'tk1','waiting');
select public.teacher_update_ticket(:'tk1','completed');
select public.teacher_call_next(:'sid');
select public.teacher_session_set_status(:'sid','paused');
reset role; set role anon;
select public.public_ticket_status(:'t2'::jsonb->>'token');
select public.public_ticket_create(:'sid', :'code', '', true, null);
reset role; set role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-00000000000b"}',false);
select public.close_session(:'sid');
select public.teacher_session_set_status(:'sid','open');
select public.teacher_session_detail(:'sid') ->> 'code';
reset role; set role anon;
select public.public_session_info(:'sid', :'code');
select public.teacher_dashboard();
select * from sadira.schools;
select count(*) filter (where (public.public_session_info(:'sid','bad')->>'ok')::boolean = false) from generate_series(1,70);
select public.public_session_info(:'sid', :'code');
reset role;
set role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-00000000000a","aal":"aal2"}',false);
select public.admin_set_account_status('00000000-0000-0000-0000-00000000000b','suspended');
select public.admin_set_account_status('00000000-0000-0000-0000-00000000000a','suspended');
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-00000000000b"}',false);
select public.teacher_dashboard();
select public.register_teacher('Guru A','SD','x','','');
select public.admin_purge_old_data(30);
reset role;
select action, target_type from sadira.admin_audit_logs order by id;
select ticket_id is not null, event_type from sadira.queue_events order by id;
