do $$
declare
  p record;
  q text;
  c text;
  sql text;
begin
  for p in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where schemaname in ('public', 'sadira')
      and (coalesce(qual, '') like '%auth.uid()%' or coalesce(with_check, '') like '%auth.uid()%')
  loop
    if coalesce(p.qual, '') ~* 'select auth\.uid\(\)' or coalesce(p.with_check, '') ~* 'select auth\.uid\(\)' then
      continue;
    end if;
    q := replace(p.qual, 'auth.uid()', '(select auth.uid())');
    c := replace(p.with_check, 'auth.uid()', '(select auth.uid())');
    sql := format('alter policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
    if q is not null then sql := sql || format(' using (%s)', q); end if;
    if c is not null then sql := sql || format(' with check (%s)', c); end if;
    execute sql;
  end loop;
end $$;

do $$
declare
  r record;
  cname text;
begin
  for r in
    select * from (values
      ('profiles', 'nip', 40), ('profiles', 'nama_lengkap', 200), ('profiles', 'email', 320), ('profiles', 'nama_sekolah', 200), ('profiles', 'avatar_url', 2048),
      ('classes', 'nama_kelas', 120), ('classes', 'tingkat', 40), ('classes', 'jurusan', 120), ('classes', 'tahun_ajaran', 20), ('classes', 'mapel', 120),
      ('students', 'nisn', 40), ('students', 'nama', 200), ('students', 'kontak_ortu', 200), ('students', 'catatan', 2000),
      ('attendance_sessions', 'mapel', 120), ('attendance_sessions', 'jam_pelajaran', 60), ('attendance_sessions', 'materi', 4000), ('attendance_sessions', 'kegiatan', 4000), ('attendance_sessions', 'catatan_kegiatan', 4000),
      ('attendance_records', 'keterangan', 500),
      ('grades', 'deskripsi_merdeka', 4000),
      ('journals', 'pendidik', 200), ('journals', 'mapel', 120), ('journals', 'jam_pelajaran', 60), ('journals', 'materi_kegiatan', 8000), ('journals', 'absensi_catatan', 4000), ('journals', 'semester', 20),
      ('finances', 'keterangan', 500), ('finances', 'pencatat', 200)
    ) as t(tbl, col, maxlen)
  loop
    cname := r.tbl || '_' || r.col || '_len';
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = r.tbl and column_name = r.col)
       and not exists (select 1 from pg_constraint where conname = cname and conrelid = format('public.%I', r.tbl)::regclass) then
      execute format('alter table public.%I add constraint %I check (char_length(%I) <= %s) not valid', r.tbl, cname, r.col, r.maxlen);
    end if;
  end loop;
  for r in
    select * from (values ('grades', 'formatif', 32768), ('classes', 'tp_titles', 32768)) as t(tbl, col, maxlen)
  loop
    cname := r.tbl || '_' || r.col || '_size';
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = r.tbl and column_name = r.col)
       and not exists (select 1 from pg_constraint where conname = cname and conrelid = format('public.%I', r.tbl)::regclass) then
      execute format('alter table public.%I add constraint %I check (pg_column_size(%I) <= %s) not valid', r.tbl, cname, r.col, r.maxlen);
    end if;
  end loop;
end $$;

create or replace function edu.health() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  out jsonb := jsonb_build_object('checked_at', now());
begin
  begin
    out := out || jsonb_build_object('db_bytes', pg_catalog.pg_database_size(current_database()));
  exception when others then out := out || jsonb_build_object('db_bytes', null);
  end;
  begin
    out := out || jsonb_build_object('tables', coalesce((
      select jsonb_agg(x order by x.bytes desc) from (
        select s.schemaname || '.' || s.relname as name, pg_catalog.pg_total_relation_size(s.relid) as bytes, s.n_live_tup as rows
        from pg_catalog.pg_stat_user_tables s
        order by pg_catalog.pg_total_relation_size(s.relid) desc
        limit 12
      ) x), '[]'::jsonb));
  exception when others then out := out || jsonb_build_object('tables', '[]'::jsonb);
  end;
  begin
    out := out || jsonb_build_object(
      'connections', (select count(*) from pg_catalog.pg_stat_activity where datname = current_database()),
      'max_connections', current_setting('max_connections')::int,
      'longest_query_s', coalesce((select round(extract(epoch from max(now() - query_start)))::int from pg_catalog.pg_stat_activity
        where state = 'active' and pid <> pg_catalog.pg_backend_pid() and datname = current_database()), 0));
  exception when others then out := out || jsonb_build_object('connections', null, 'max_connections', null, 'longest_query_s', null);
  end;
  begin
    out := out || (select jsonb_build_object(
      'cache_hit', case when blks_hit + blks_read > 0 then round(blks_hit::numeric / (blks_hit + blks_read), 4) else null end,
      'deadlocks', deadlocks, 'temp_bytes', temp_bytes)
      from pg_catalog.pg_stat_database where datname = current_database());
  exception when others then out := out || jsonb_build_object('cache_hit', null);
  end;
  begin
    out := out || jsonb_build_object(
      'users_total', (select count(*) from auth.users),
      'signups_24h', (select count(*) from auth.users where created_at > now() - interval '1 day'));
  exception when others then out := out || jsonb_build_object('users_total', null, 'signups_24h', null);
  end;
  return out;
end;
$$;

create or replace function public.server_edu_report(p_actor_email text, p_action text, p_args jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Akses server ditolak.' using errcode = '42501';
  end if;
  if char_length(coalesce(p_actor_email, '')) > 200 or coalesce(p_actor_email, '') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Identitas admin tidak valid.' using errcode = '22023';
  end if;
  if p_action = 'reports' then
    return edu.reports();
  elsif p_action = 'integrity' then
    return edu.integrity();
  elsif p_action = 'health' then
    return edu.health();
  end if;
  raise exception 'Aksi tidak dikenal.' using errcode = '22023';
end;
$$;

revoke all on function edu.health() from public, anon, authenticated;
revoke all on function public.server_edu_report(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_edu_report(text, text, jsonb) to service_role;
