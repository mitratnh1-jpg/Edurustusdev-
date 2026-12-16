\set ON_ERROR_STOP 1
\pset format aligned
select key as bagian, value as nilai from jsonb_each(edu.integrity() - 'counts' - 'checked_at') order by 1;
select key as tabel, value as baris from jsonb_each(edu.integrity() -> 'counts') order by 1;
select case when (i ->> 'paid_without_subscription')::int = 0 and (i ->> 'items_total_mismatch')::int = 0 and (i ->> 'total_mismatch')::int = 0
  and (i ->> 'subs_bad_range')::int = 0 and (i ->> 'open_duplicate_totals')::int = 0
  and exists (select 1 from pg_proc where proname = 'server_edu') and exists (select 1 from pg_trigger where tgname = 'edu_orders_audit')
  and has_function_privilege('authenticated', 'public.edu_checkout(jsonb,text)', 'execute')
  and not has_function_privilege('authenticated', 'public.server_edu(text,text,jsonb)', 'execute')
  and not has_table_privilege('authenticated', 'edu.orders', 'select')
  then 'PULIH: integritas lulus' else 'PULIH: ADA MASALAH' end as hasil
from (select edu.integrity() i) x;
