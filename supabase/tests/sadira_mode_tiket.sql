\set ON_ERROR_STOP 1
create temp table hasil (uji text, ok boolean);
grant all on hasil to anon, authenticated;
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000d1', 'guru-mode@x', '{"display_name":"Guru Mode"}');
update sadira.profiles set account_status = 'active' where user_id = '00000000-0000-0000-0000-0000000000d1';
insert into sadira.schools (id, name, school_code) values ('11000000-0000-4000-8000-000000000001', 'SD Mode', 'SD-MODE');
insert into sadira.classes (id, school_id, class_name, academic_year) values ('21000000-0000-4000-8000-000000000001', '11000000-0000-4000-8000-000000000001', 'VI M', '2026/2027');
insert into sadira.teacher_assignments (teacher_user_id, school_id, class_id) values ('00000000-0000-0000-0000-0000000000d1', '11000000-0000-4000-8000-000000000001', '21000000-0000-4000-8000-000000000001');
insert into sadira.queue_sessions (id, school_id, class_id, session_date, status, event_code_hash, expires_at, max_tickets) values
 ('31000000-0000-4000-8000-000000000001', '11000000-0000-4000-8000-000000000001', '21000000-0000-4000-8000-000000000001', current_date, 'open', sadira.sha('KODEA'), now() + interval '3 hours', 100),
 ('31000000-0000-4000-8000-000000000002', '11000000-0000-4000-8000-000000000001', '21000000-0000-4000-8000-000000000001', current_date, 'open', sadira.sha('KODEB'), now() + interval '3 hours', 100);
select set_config('request.headers', '{"cf-connecting-ip":"9.9.9.9"}', false);

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d1"}', false);
do $$
declare r jsonb;
begin
  r := public.teacher_session_set_mode('31000000-0000-4000-8000-000000000001', 'langsung');
  insert into hasil select 'mode: guru mengganti ke langsung', (r->>'ok')::boolean and (r->>'changed')::boolean;
  r := public.teacher_session_set_mode('31000000-0000-4000-8000-000000000001', 'langsung');
  insert into hasil select 'mode: panggilan ulang aman', (r->>'ok')::boolean and not (r->>'changed')::boolean;
  begin
    perform public.teacher_session_set_mode('31000000-0000-4000-8000-000000000001', 'bebas');
    insert into hasil values ('mode: nilai tidak sah ditolak', false);
  exception when others then
    insert into hasil values ('mode: nilai tidak sah ditolak', true);
  end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ee"}', false);
do $$
begin
  perform public.teacher_session_set_mode('31000000-0000-4000-8000-000000000001', 'nama');
  insert into hasil values ('mode: guru lain ditolak', false);
exception when others then
  insert into hasil values ('mode: guru lain ditolak', true);
end $$;
reset role;

set role anon;
select set_config('request.jwt.claims', '', false);
do $$
declare r jsonb; a jsonb; b jsonb;
begin
  r := public.public_session_info('31000000-0000-4000-8000-000000000001', 'kodea');
  insert into hasil select 'info: memuat ticket_mode', r->'session'->>'ticket_mode' = 'langsung';
  r := public.public_session_info('31000000-0000-4000-8000-000000000002', 'KODEB');
  insert into hasil select 'info: bawaan mode nama', r->'session'->>'ticket_mode' = 'nama';

  r := public.public_ticket_create('31000000-0000-4000-8000-000000000001', 'KODEA', '', true, '');
  insert into hasil select 'langsung: tanpa kunci perangkat ditolak', not (r->>'ok')::boolean;
  a := public.public_ticket_create('31000000-0000-4000-8000-000000000001', 'KODEA', '', true, 'perangkat-aaaaaaaaaaaa');
  b := public.public_ticket_create('31000000-0000-4000-8000-000000000001', 'KODEA', '', true, 'perangkat-aaaaaaaaaaaa');
  insert into hasil select 'idempoten: nomor sama', (a->>'ok')::boolean and (b->>'ok')::boolean and a->>'queue_number' = b->>'queue_number' and (b->>'existing')::boolean;
  insert into hasil select 'idempoten: token kedua berlaku', (public.public_ticket_status(b->>'token')->>'ok')::boolean;
  insert into hasil select 'idempoten: token pertama tidak berlaku', not (public.public_ticket_status(a->>'token')->>'ok')::boolean;

  r := public.public_ticket_set_label(b->>'token', 'Bu <Sari>');
  insert into hasil select 'label: tersimpan dan dibersihkan', (r->>'ok')::boolean and r->>'label' = 'Bu Sari' and (r->>'changed')::boolean;
  r := public.public_ticket_set_label(b->>'token', 'Bu Sari');
  insert into hasil select 'label: idempoten', (r->>'ok')::boolean and not (r->>'changed')::boolean;
  r := public.public_ticket_status(b->>'token');
  insert into hasil select 'status: memuat mode dan label', r->'ticket'->>'ticket_mode' = 'langsung' and r->'ticket'->>'label' = 'Bu Sari';
  r := public.public_ticket_set_label(a->>'token', 'Orang Lain');
  insert into hasil select 'label: token lama ditolak', not (r->>'ok')::boolean;
  r := public.public_ticket_set_label('xx', 'A');
  insert into hasil select 'label: format token salah ditolak', not (r->>'ok')::boolean;

  r := public.public_ticket_create('31000000-0000-4000-8000-000000000002', 'KODEB', '', true, 'perangkat-bbbbbbbbbbbb');
  insert into hasil select 'nama: label kosong ditolak', not (r->>'ok')::boolean and r->>'error' = 'Isi nama orang tua / wali murid.';
  a := public.public_ticket_create('31000000-0000-4000-8000-000000000002', 'KODEB', 'Pak Budi', true, 'perangkat-bbbbbbbbbbbb');
  b := public.public_ticket_create('31000000-0000-4000-8000-000000000002', 'KODEB', 'Pak Budi', true, 'perangkat-bbbbbbbbbbbb');
  insert into hasil select 'nama: percobaan ulang mendapat nomor sama', (a->>'ok')::boolean and a->>'queue_number' = b->>'queue_number';
  r := public.public_ticket_create('31000000-0000-4000-8000-000000000002', 'KODEB', 'Bu Cici', true, null);
  insert into hasil select 'nama: tanpa kunci perangkat tetap boleh', (r->>'ok')::boolean and (r->>'queue_number')::int = 2;
end $$;
reset role;
insert into hasil select 'idempoten: last_queue_number naik sekali', last_queue_number = 1 from sadira.queue_sessions where id = '31000000-0000-4000-8000-000000000001';
insert into hasil select 'idempoten: hanya satu tiket', count(*) = 1 from sadira.queue_tickets where session_id = '31000000-0000-4000-8000-000000000001';

update sadira.queue_tickets set minimal_parent_fields = '{}' where session_id = '31000000-0000-4000-8000-000000000001';
set role anon;
do $$
declare r jsonb;
begin
  r := public.public_ticket_create('31000000-0000-4000-8000-000000000001', 'KODEA', 'Bu Dewi', true, 'perangkat-aaaaaaaaaaaa');
  insert into hasil select 'ulang: percobaan ulang dengan label tetap nomor sama', (r->>'existing')::boolean and (r->>'queue_number')::int = 1;
end $$;
reset role;
insert into hasil select 'ulang: label kosong diisi dari percobaan ulang', minimal_parent_fields->>'label' = 'Bu Dewi' from sadira.queue_tickets where session_id = '31000000-0000-4000-8000-000000000001';

update sadira.queue_sessions set status = 'paused' where id = '31000000-0000-4000-8000-000000000002';
set role anon;
do $$
declare r jsonb;
begin
  r := public.public_ticket_create('31000000-0000-4000-8000-000000000002', 'KODEB', 'Bu Euis', true, 'perangkat-cccccccccccc');
  insert into hasil select 'paused: tiket baru ditolak', not (r->>'ok')::boolean and r->>'error' like 'Pendaftaran%';
  r := public.public_ticket_create('31000000-0000-4000-8000-000000000002', 'KODEB', 'Pak Budi', true, 'perangkat-bbbbbbbbbbbb');
  insert into hasil select 'paused: tiket lama tetap bisa diambil ulang', (r->>'ok')::boolean and (r->>'existing')::boolean;
end $$;
reset role;
update sadira.queue_sessions set status = 'closed' where id = '31000000-0000-4000-8000-000000000002';
set role anon;
do $$
declare r jsonb;
begin
  r := public.public_ticket_create('31000000-0000-4000-8000-000000000002', 'KODEB', 'Bu Fani', true, 'perangkat-dddddddddddd');
  insert into hasil select 'closed: tiket baru ditolak', not (r->>'ok')::boolean;
end $$;
reset role;

update sadira.queue_sessions set status = 'open' where id = '31000000-0000-4000-8000-000000000002';
insert into sadira.rate_limits (bucket, window_start, hits) values (sadira.bucket_key('ticket-create', '31000000-0000-4000-8000-000000000001'), now(), 120)
on conflict (bucket) do update set hits = 120, window_start = now();
set role anon;
do $$
declare r jsonb;
begin
  r := public.public_ticket_create('31000000-0000-4000-8000-000000000001', 'KODEA', '', true, 'perangkat-eeeeeeeeeeee');
  insert into hasil select 'batas: sesi penuh dibatasi', not (r->>'ok')::boolean and r->>'error' like 'Terlalu banyak%';
  r := public.public_ticket_create('31000000-0000-4000-8000-000000000002', 'KODEB', 'Bu Gina', true, 'perangkat-ffffffffffff');
  insert into hasil select 'batas: sesi lain tidak terblokir', (r->>'ok')::boolean;
end $$;
reset role;
select uji, ok from hasil where not ok or ok is null;
select case when bool_and(coalesce(ok, false)) then 'SADIRA MODE TIKET: semua uji lulus (' || count(*) || ')' else 'SADIRA MODE TIKET: ADA YANG GAGAL' end from hasil;
