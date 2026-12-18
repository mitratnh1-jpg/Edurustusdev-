\set ON_ERROR_STOP 1
create temp table hasil (uji text, ok boolean);
grant all on hasil to anon, authenticated;
insert into sadira.schools (id, name, school_code) values ('10000000-0000-4000-8000-000000000001', 'SD Denyut', 'SD-DNY');
insert into sadira.classes (id, school_id, class_name, academic_year) values ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'VI A', '2026/2027');
insert into sadira.queue_sessions (id, school_id, class_id, session_date, status, event_code_hash, expires_at) values
 ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', current_date, 'open', 'x', now() + interval '3 hours'),
 ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', current_date, 'open', 'x', now() - interval '1 minute');
insert into sadira.queue_tickets (session_id, queue_number, ticket_token_hash, status, minimal_parent_fields, updated_at) values
 ('30000000-0000-4000-8000-000000000001', 1, sadira.sha(repeat('a', 64)), 'completed', '{"nama":"Rahasia Satu"}', now() - interval '5 minutes'),
 ('30000000-0000-4000-8000-000000000001', 2, sadira.sha(repeat('b', 64)), 'serving', '{"nama":"Rahasia Dua"}', now() - interval '4 minutes'),
 ('30000000-0000-4000-8000-000000000001', 3, sadira.sha(repeat('c', 64)), 'called', '{}', now() - interval '3 minutes'),
 ('30000000-0000-4000-8000-000000000001', 5, sadira.sha(repeat('d', 64)), 'waiting', '{}', now() - interval '2 minutes'),
 ('30000000-0000-4000-8000-000000000001', 4, sadira.sha(repeat('e', 64)), 'waiting', '{}', now() - interval '2 minutes');

set role anon;
do $$
declare p jsonb; v0 bigint; i int; r jsonb; lim boolean := false;
begin
  p := public.public_session_pulse('30000000-0000-4000-8000-000000000001');
  insert into hasil select 'denyut: daftar nomor per status', p->'waiting' = '[4,5]'::jsonb and p->'called' = '[3]'::jsonb and p->'serving' = '[2]'::jsonb and p->>'status' = 'open' and (p->>'n')::int = 5;
  insert into hasil select 'denyut: tanpa nama dan data pribadi', p::text !~* 'rahasia|nama|token|hash|class|school';
  v0 := (p->>'v')::bigint;
  insert into hasil select 'denyut: versi dari perubahan terakhir', v0 > 0;
  p := public.public_session_pulse('30000000-0000-4000-8000-000000000002');
  insert into hasil select 'denyut: sesi lewat batas waktu terbaca expired', p->>'status' = 'expired' and p->'waiting' = '[]'::jsonb;
  p := public.public_session_pulse('30000000-0000-4000-8000-0000000000ff');
  insert into hasil select 'denyut: sesi tak dikenal', p = '{"ok": false}'::jsonb;
  for i in 1..40 loop p := public.public_session_pulse('30000000-0000-4000-8000-000000000001'); end loop;
  insert into hasil select 'denyut: tidak terkena pembatas', (p->>'ok')::boolean;
  for i in 1..30 loop r := public.public_ticket_status(repeat('d', 64)); end loop;
  insert into hasil select 'status tiket: 30 per menit per tiket lolos', (r->>'ok')::boolean and (r->'ticket'->>'position')::int = 2 and (r->'ticket'->>'current_number')::int = 3;
  r := public.public_ticket_status(repeat('d', 64));
  insert into hasil select 'status tiket: ke-31 dibatasi', not (r->>'ok')::boolean and r->>'error' like 'Terlalu sering%';
  r := public.public_ticket_status(repeat('e', 64));
  insert into hasil select 'status tiket: tiket lain tidak ikut terblokir', (r->>'ok')::boolean and (r->'ticket'->>'position')::int = 1;
  r := public.public_ticket_status('zz');
  insert into hasil select 'status tiket: format salah ditolak', not (r->>'ok')::boolean and r->>'error' like 'Tiket tidak ditemukan%';
end $$;
reset role;
update sadira.queue_tickets set status = 'called', updated_at = now() where queue_number = 4 and session_id = '30000000-0000-4000-8000-000000000001';
set role anon;
do $$
declare p jsonb;
begin
  p := public.public_session_pulse('30000000-0000-4000-8000-000000000001');
  insert into hasil select 'denyut: versi naik saat nomor dipanggil', (p->>'v')::bigint > (select floor(extract(epoch from now() - interval '1 minute') * 1000)) and p->'called' = '[3,4]'::jsonb;
end $$;
reset role;
select uji, ok from hasil where not ok or ok is null;
select case when bool_and(coalesce(ok, false)) then 'SADIRA DENYUT: semua uji lulus (' || count(*) || ')' else 'SADIRA DENYUT: ADA YANG GAGAL' end from hasil;
