\set ON_ERROR_STOP 1
create temp table hasil (uji text, ok boolean);
create temp table racun (n serial, isi text);
grant all on hasil, racun to anon;
insert into racun (isi) values
 (''' or ''1''=''1'), ('''; drop table sadira.queue_tickets; --'), (''' union select email from auth.users --'),
 ('$$; delete from public.students; $$'), ('\''; select pg_sleep(5); --'), ('%'' or 1=1 /*'), ('"; truncate edu.orders; --'),
 ('<script>alert(1)</script>'), ('{"$ne":null}'), (repeat('a', 100000)), (E'baris\nbaru\ttab'), ('');

insert into hasil select 'pengunjung hanya bisa memanggil fungsi yang diizinkan', coalesce(array_agg(p.oid::regprocedure::text order by p.oid::regprocedure::text), '{}') = array[
 'periksa_sesi()', 'public_session_info(uuid,text)', 'public_session_pulse(uuid)', 'public_ticket_create(uuid,text,text,boolean,text)', 'public_ticket_set_label(text,text)', 'public_ticket_status(text)']
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname in ('public', 'edu', 'sadira') and has_schema_privilege('anon', n.oid, 'usage') and has_function_privilege('anon', p.oid, 'execute');

insert into hasil select 'pengunjung tidak punya hak atas tabel atau kolom apa pun', not exists (
  select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public', 'edu', 'sadira') and c.relkind in ('r', 'p', 'v', 'm', 'f')
    and (has_table_privilege('anon', c.oid, 'select, insert, update, delete, truncate, references, trigger') or has_any_column_privilege('anon', c.oid, 'select, insert, update, references')));
insert into hasil select 'pengunjung tidak punya hak atas urutan nomor', not exists (
  select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public', 'edu', 'sadira') and case when c.relkind = 'S' then has_sequence_privilege('anon', c.oid, 'usage, select, update') else false end);
insert into hasil select 'skema dalam tertutup', not has_schema_privilege('anon', 'edu', 'usage') and not has_schema_privilege('anon', 'sadira', 'usage');
insert into hasil select 'pengunjung tidak mewarisi peran lain', not exists (select 1 from pg_auth_members where member = 'anon'::regrole);
insert into hasil select 'semua tabel memakai pembatas baris', not exists (
  select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'edu', 'sadira') and c.relkind in ('r', 'p') and not c.relrowsecurity);
insert into hasil select 'tidak ada aturan baris untuk pengunjung', not exists (
  select 1 from pg_policies where schemaname in ('public', 'edu', 'sadira') and roles && array['anon', 'public']::name[]);
insert into hasil select 'fungsi berhak tinggi mengunci jalur pencarian', not exists (
  select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'edu', 'sadira') and p.prosecdef and not coalesce(p.proconfig::text, '') ~ 'search_path');
insert into hasil select 'perintah yang disusun saat berjalan tidak terjangkau pemakai', not exists (
  select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'edu', 'sadira') and p.prosrc ~* '\mexecute\M'
    and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute')) and has_schema_privilege('authenticated', n.oid, 'usage'));

insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000f1', 'guru-anon@x', '{"display_name":"Guru Anon"}');
insert into sadira.schools (id, name, school_code) values ('11000000-0000-4000-8000-0000000000f1', 'SD Anon', 'SD-ANON');
insert into sadira.classes (id, school_id, class_name, academic_year) values ('21000000-0000-4000-8000-0000000000f1', '11000000-0000-4000-8000-0000000000f1', 'VI A', '2026/2027');
insert into sadira.queue_sessions (id, school_id, class_id, session_date, status, event_code_hash, expires_at, max_tickets) values
 ('31000000-0000-4000-8000-0000000000f1', '11000000-0000-4000-8000-0000000000f1', '21000000-0000-4000-8000-0000000000f1', current_date, 'open', sadira.sha('KODEF'), now() + interval '3 hours', 100);
create temp table awal as select (select count(*) from auth.users) as akun, (select count(*) from sadira.queue_tickets) as tiket, (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'edu', 'sadira')) as benda;

set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
do $$
declare
  k record;
  r jsonb;
  lolos integer := 0;
  galat integer := 0;
  jalan integer := 0;
begin
  for k in select n, isi from racun loop
    perform set_config('request.headers', jsonb_build_object('cf-connecting-ip', '10.0.0.' || k.n)::text, false);
    begin
      r := public.public_session_info('31000000-0000-4000-8000-0000000000f1', k.isi);
      if (r ->> 'ok')::boolean then lolos := lolos + 1; end if;
      r := public.public_ticket_create('31000000-0000-4000-8000-0000000000f1', k.isi, k.isi, true, k.isi);
      if (r ->> 'ok')::boolean then lolos := lolos + 1; end if;
      r := public.public_ticket_status(k.isi);
      if (r ->> 'ok')::boolean then lolos := lolos + 1; end if;
      r := public.public_ticket_set_label(k.isi, k.isi);
      if (r ->> 'ok')::boolean then lolos := lolos + 1; end if;
      jalan := jalan + 1;
    exception when others then
      galat := galat + 1;
    end;
  end loop;
  insert into hasil values ('semua masukan berbahaya dijalankan', jalan >= 12), ('tidak ada masukan berbahaya yang diterima', lolos = 0), ('tidak ada galat database dari masukan berbahaya', galat = 0);
end $$;
do $$
declare
  k record;
  r jsonb;
  rusak integer := 0;
  tiket integer := 0;
begin
  for k in select n, isi from racun where isi <> '' loop
    perform set_config('request.headers', jsonb_build_object('cf-connecting-ip', '10.0.1.' || k.n)::text, false);
    r := public.public_ticket_create('31000000-0000-4000-8000-0000000000f1', 'KODEF', k.isi, true, 'perangkat-uji-anon-' || k.n);
    if (r ->> 'ok')::boolean then tiket := tiket + 1; end if;
    r := public.public_ticket_status(r ->> 'token');
    if coalesce(r #>> '{ticket,label}', '<') ~ '[<>[:cntrl:]]' or char_length(r #>> '{ticket,label}') > 40 then rusak := rusak + 1; end if;
  end loop;
  insert into hasil values ('nama berbahaya hanya tersimpan sebagai teks bersih', tiket >= 11 and rusak = 0);
end $$;
do $$
declare
  t text;
  tembus integer := 0;
begin
  foreach t in array array['select 1 from public.students', 'select 1 from public.profiles', 'select 1 from edu.orders', 'select 1 from sadira.queue_tickets', 'select 1 from auth.users',
    'delete from public.students', 'update public.profiles set id = id', 'truncate public.students', 'create table public.titipan (a int)', 'select public.edu_me()', 'select public.admin_overview()',
    'select public.server_admin(''x'', ''{}'')', 'select public.server_edu(''entitlement'', ''{}'')', 'select public.server_sesi(''x'', ''x'', ''{}'')'] loop
    begin
      execute t;
      tembus := tembus + 1;
      raise notice 'TEMBUS %', t;
    exception when insufficient_privilege or undefined_function then null;
    end;
  end loop;
  insert into hasil values ('akses langsung ke data dan fungsi server ditolak', tembus = 0);
end $$;
reset role;

insert into hasil select 'data dan susunan database utuh setelah serangan', a.akun = (select count(*) from auth.users) and (select count(*) from sadira.queue_tickets) = a.tiket + 11
  and a.benda = (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'edu', 'sadira')) from awal a;
select uji, case when ok then 'ok' else 'GAGAL' end from hasil;
select case when bool_and(ok) and count(*) = 15 then 'AUDIT PENGUNJUNG: semua uji lulus' else 'ADA MASALAH' end from hasil;
