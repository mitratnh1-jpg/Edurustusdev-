alter table sadira.admin_audit_logs alter column admin_user_id drop not null;
alter table sadira.admin_audit_logs add column if not exists actor_email text check (actor_email is null or char_length(actor_email) <= 200);

create or replace function sadira.server_actor() returns text
language sql stable security definer set search_path = '' as $$
  select case
    when coalesce(auth.jwt() ->> 'role', '') = 'service_role'
      then nullif(current_setting('sadira.actor_email', true), '')
    else null
  end
$$;

create or replace function sadira.require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if sadira.server_actor() is not null then
    return;
  end if;
  if not sadira.is_super_admin() then
    raise exception 'Akses admin ditolak.' using errcode = '42501';
  end if;
  if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then
    raise exception 'Verifikasi MFA diperlukan untuk Admin Pusat.' using errcode = '42501';
  end if;
end;
$$;

create or replace function sadira.audit(p_action text, p_target_type text, p_target_id text, p_meta jsonb) returns void
language sql volatile security definer set search_path = '' as $$
  insert into sadira.admin_audit_logs (admin_user_id, actor_email, action, target_type, target_id, metadata_minimal)
  values (auth.uid(), sadira.server_actor(), p_action, p_target_type, p_target_id, coalesce(p_meta, '{}'::jsonb))
$$;

create or replace function public.server_admin(p_actor_email text, p_action text, p_args jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  a jsonb := coalesce(p_args, '{}'::jsonb);
  actor text := lower(btrim(coalesce(p_actor_email, '')));
  ids uuid[];
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Akses server ditolak.' using errcode = '42501';
  end if;
  if char_length(actor) > 200 or actor !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Identitas admin tidak valid.' using errcode = '22023';
  end if;
  if jsonb_typeof(a) <> 'object' then
    raise exception 'Argumen tidak valid.' using errcode = '22023';
  end if;
  perform set_config('sadira.actor_email', actor, true);

  if p_action = 'summary' then
    return jsonb_build_object(
      'pending', (select count(*) from sadira.teacher_registrations where verification_status = 'pending'),
      'oldest_pending_at', (select min(created_at) from sadira.teacher_registrations where verification_status = 'pending'));
  elsif p_action = 'overview' then
    return public.admin_overview();
  elsif p_action = 'school_save' then
    return public.admin_school_save(nullif(a ->> 'school_id', '')::uuid, a ->> 'name', a ->> 'school_code', a ->> 'status');
  elsif p_action = 'class_save' then
    return public.admin_class_save(nullif(a ->> 'class_id', '')::uuid, nullif(a ->> 'school_id', '')::uuid,
      a ->> 'class_name', a ->> 'academic_year', a ->> 'status');
  elsif p_action = 'review_registration' then
    if jsonb_typeof(coalesce(a -> 'class_ids', '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(a -> 'class_ids', '[]'::jsonb)) > 50 then
      raise exception 'Daftar kelas tidak valid.' using errcode = '22023';
    end if;
    select coalesce(array_agg(x::uuid), '{}') into ids from jsonb_array_elements_text(coalesce(a -> 'class_ids', '[]'::jsonb)) x;
    return public.admin_review_registration(nullif(a ->> 'registration_id', '')::uuid, a ->> 'decision',
      nullif(a ->> 'school_id', '')::uuid, ids, a ->> 'note');
  elsif p_action = 'set_account_status' then
    return public.admin_set_account_status(nullif(a ->> 'user_id', '')::uuid, a ->> 'status');
  elsif p_action = 'assign_class' then
    return public.admin_assign_class(nullif(a ->> 'user_id', '')::uuid, nullif(a ->> 'class_id', '')::uuid, (a ->> 'assign')::boolean);
  elsif p_action = 'purge_old_data' then
    return public.admin_purge_old_data((a ->> 'days')::integer);
  end if;
  raise exception 'Aksi tidak dikenal.' using errcode = '22023';
end;
$$;

revoke all on function sadira.server_actor() from public, anon, authenticated;
revoke all on function public.server_admin(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_admin(text, text, jsonb) to service_role;
