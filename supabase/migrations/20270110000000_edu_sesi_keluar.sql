create or replace function public.periksa_sesi() returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  c jsonb := nullif(current_setting('request.jwt.claims', true), '')::jsonb;
begin
  if c ->> 'role' = 'authenticated' and c ->> 'session_id' is not null
     and not exists (select 1 from auth.sessions s where s.id = (c ->> 'session_id')::uuid) then
    raise sqlstate 'PGRST' using
      message = jsonb_build_object('code', 'EDU401', 'message', 'Sesi berakhir. Silakan masuk lagi.')::text,
      detail = jsonb_build_object('status', 401, 'headers', '{}'::jsonb)::text;
  end if;
end;
$$;
revoke all on function public.periksa_sesi() from public;
grant execute on function public.periksa_sesi() to anon, authenticated, service_role;

create or replace function public.server_sesi(p_actor_email text, p_action text, p_args jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Akses server ditolak.' using errcode = '42501';
  end if;
  return jsonb_build_object('aktif', exists (
    select 1 from auth.sessions s
    where s.id = (p_args ->> 'session_id')::uuid and s.user_id = (p_args ->> 'user_id')::uuid));
end;
$$;
revoke all on function public.server_sesi(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_sesi(text, text, jsonb) to service_role;

do $$
declare
  lama text;
begin
  if not exists (select 1 from pg_roles where rolname = 'authenticator') then
    return;
  end if;
  if not has_table_privilege('auth.sessions', 'select') then
    raise exception 'Akun database ini tidak bisa membaca daftar sesi masuk. Pemeriksaan sesi tidak dipasang.';
  end if;
  select split_part(x, '=', 2) into lama
  from pg_db_role_setting s, unnest(s.setconfig) x
  where s.setrole = (select oid from pg_roles where rolname = 'authenticator')
    and s.setdatabase in (0, (select oid from pg_database where datname = current_database()))
    and x like 'pgrst.db_pre_request=%' and split_part(x, '=', 2) not in ('', 'public.periksa_sesi')
  limit 1;
  if lama is not null then
    raise exception 'Sudah ada pemeriksaan lain (%) sebelum permintaan. Panggil public.periksa_sesi() dari sana.', lama;
  end if;
  execute 'alter role authenticator set pgrst.db_pre_request = ''public.periksa_sesi''';
end;
$$;

notify pgrst, 'reload config';
notify pgrst, 'reload schema';
