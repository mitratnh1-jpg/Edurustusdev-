create or replace function sadira.price_per_use() returns integer
language sql immutable set search_path = '' as $$ select 20000 $$;

revoke all on function sadira.price_per_use() from public, anon, authenticated;

update edu.meta set v = v + 1 where k = 'catalog';
