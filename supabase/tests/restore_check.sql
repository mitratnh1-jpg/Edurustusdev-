\set ON_ERROR_STOP 1
\pset format aligned
select key as bagian, value as nilai from jsonb_each(edu.integrity() - 'counts' - 'checked_at') order by 1;
select key as tabel, value as baris from jsonb_each(edu.integrity() -> 'counts') order by 1;
select n.nspname as skema, (select count(*) from pg_class c where c.relnamespace = n.oid and c.relkind = 'r') as tabel,
  (select count(*) from pg_proc p where p.pronamespace = n.oid) as fungsi,
  (select count(*) from pg_policies p where p.schemaname = n.nspname) as kebijakan,
  (select count(*) from pg_trigger t join pg_class c on c.oid = t.tgrelid where c.relnamespace = n.oid and not t.tgisinternal) as pemicu
from pg_namespace n where n.nspname in ('public', 'edu', 'sadira') order by 1;
select n.nspname || '.' || c.relname as tabel, (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from %I.%I', n.nspname, c.relname), false, true, '')))[1]::text::bigint as baris
from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'edu', 'sadira') and c.relkind = 'r' order by 1;
select tgname as pemicu_akun from pg_trigger where tgrelid = 'auth.users'::regclass and tgname in ('sadira_on_auth_user_created', 'edu_setuju_sekolah', 'edu_ev_signup', 'edu_tolak_email_blokir', 'edu_email_tunggal') order by 1;
select case when (i ->> 'paid_without_subscription')::int = 0 and (i ->> 'items_total_mismatch')::int = 0 and (i ->> 'total_mismatch')::int = 0
  and (i ->> 'subs_bad_range')::int = 0 and (i ->> 'open_duplicate_totals')::int = 0
  and exists (select 1 from pg_proc where proname = 'server_edu') and exists (select 1 from pg_trigger where tgname = 'edu_orders_audit')
  and (select count(*) from pg_trigger where tgrelid = 'auth.users'::regclass and tgname in ('sadira_on_auth_user_created', 'edu_setuju_sekolah', 'edu_ev_signup', 'edu_tolak_email_blokir', 'edu_email_tunggal')) = 4 + (to_regprocedure('edu.email_tunggal()') is not null)::int
  and not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'edu', 'sadira') and c.relkind = 'r' and not c.relrowsecurity)
  and has_function_privilege('authenticated', 'public.edu_checkout(jsonb,text)', 'execute')
  and not has_function_privilege('authenticated', 'public.server_edu(text,text,jsonb)', 'execute')
  and not has_table_privilege('authenticated', 'edu.orders', 'select')
  then 'PULIH: integritas lulus' else 'PULIH: ADA MASALAH' end as hasil
from (select edu.integrity() i) x;
