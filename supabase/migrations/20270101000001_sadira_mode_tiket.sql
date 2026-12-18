alter table sadira.queue_sessions add column if not exists ticket_mode text not null default 'nama';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'queue_sessions_ticket_mode_check' and conrelid = 'sadira.queue_sessions'::regclass) then
    alter table sadira.queue_sessions add constraint queue_sessions_ticket_mode_check check (ticket_mode in ('nama', 'langsung'));
  end if;
end;
$$;

create or replace function public.teacher_session_set_mode(p_session_id uuid, p_mode text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  cur text;
begin
  perform sadira.require_teacher_session(p_session_id);
  if p_mode is null or p_mode not in ('nama', 'langsung') then
    raise exception 'Cara ambil nomor tidak valid.';
  end if;
  select qs.ticket_mode into cur from sadira.queue_sessions qs where qs.id = p_session_id for update;
  if cur is distinct from p_mode then
    update sadira.queue_sessions set ticket_mode = p_mode where id = p_session_id;
    insert into sadira.queue_events (session_id, event_type, actor_user_id) values (p_session_id, 'mode_' || p_mode, auth.uid());
  end if;
  return jsonb_build_object('ok', true, 'ticket_mode', p_mode, 'changed', cur is distinct from p_mode);
end;
$$;

create or replace function public.public_session_info(p_session_id uuid, p_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  s record;
  waiting integer;
begin
  if sadira.over_limit('bad-code', p_session_id::text, 20, 600) or not sadira.hit_limit('session-info', p_session_id::text, 300, 600) then
    return jsonb_build_object('ok', false, 'error', 'Terlalu banyak percobaan. Tunggu beberapa menit lalu pindai ulang QR.');
  end if;
  perform sadira.expire_if_needed(p_session_id);
  select qs.id, qs.status, qs.session_date, qs.expires_at, qs.event_code_hash, qs.ticket_mode, c.class_name, c.academic_year, sc.name as school_name
  into s
  from sadira.queue_sessions qs
  join sadira.classes c on c.id = qs.class_id
  join sadira.schools sc on sc.id = qs.school_id
  where qs.id = p_session_id;
  if not found or s.event_code_hash <> sadira.sha(upper(sadira.clean_text(p_code, 40))) then
    perform sadira.hit_limit('bad-code', p_session_id::text, 20, 600);
    return jsonb_build_object('ok', false, 'error', 'QR atau kode sesi tidak valid. Pindai ulang QR yang dipasang sekolah.');
  end if;
  select count(*) into waiting from sadira.queue_tickets t where t.session_id = s.id and t.status = 'waiting';
  return jsonb_build_object('ok', true, 'session', jsonb_build_object(
    'school_name', s.school_name, 'class_name', s.class_name, 'academic_year', s.academic_year,
    'session_date', s.session_date, 'status', s.status, 'expires_at', s.expires_at, 'waiting', waiting,
    'registration_open', s.status = 'open', 'ticket_mode', s.ticket_mode));
end;
$$;

create or replace function public.public_ticket_create(p_session_id uuid, p_code text, p_parent_label text, p_consent boolean, p_device_key text)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  s sadira.queue_sessions;
  old sadira.queue_tickets;
  label text := sadira.clean_text(p_parent_label, 40);
  device text := btrim(coalesce(p_device_key, ''));
  device_hash text;
  token text;
  n integer;
  t_id uuid;
begin
  if sadira.over_limit('bad-code', p_session_id::text, 20, 600) or not sadira.hit_limit('ticket-create', p_session_id::text, 120, 60) then
    return jsonb_build_object('ok', false, 'error', 'Terlalu banyak permintaan dari jaringan ini. Coba lagi sebentar lagi.');
  end if;
  if coalesce(p_consent, false) is not true then
    return jsonb_build_object('ok', false, 'error', 'Setujui pemberitahuan privasi sebelum mengambil tiket.');
  end if;
  if device <> '' and device !~ '^[A-Za-z0-9_-]{16,100}$' then
    return jsonb_build_object('ok', false, 'error', 'Permintaan tidak valid. Muat ulang halaman lalu coba lagi.');
  end if;
  device_hash := case when device = '' then null else sadira.sha('device:' || device) end;
  perform sadira.expire_if_needed(p_session_id);
  select * into s from sadira.queue_sessions where id = p_session_id for update;
  if not found or s.event_code_hash <> sadira.sha(upper(sadira.clean_text(p_code, 40))) then
    perform sadira.hit_limit('bad-code', p_session_id::text, 20, 600);
    return jsonb_build_object('ok', false, 'error', 'QR atau kode sesi tidak valid. Pindai ulang QR yang dipasang sekolah.');
  end if;
  if s.ticket_mode = 'langsung' and device_hash is null then
    return jsonb_build_object('ok', false, 'error', 'Perangkat tidak dikenali. Muat ulang halaman lalu coba lagi.');
  end if;
  if device_hash is not null then
    select * into old from sadira.queue_tickets t
    where t.session_id = s.id and t.device_key_hash = device_hash and t.status in ('waiting', 'called', 'serving')
    order by t.queue_number desc limit 1 for update;
    if found then
      token := encode(extensions.gen_random_bytes(32), 'hex');
      if label <> '' and coalesce(old.minimal_parent_fields ->> 'label', '') = '' then
        update sadira.queue_tickets set ticket_token_hash = sadira.sha(token),
          minimal_parent_fields = minimal_parent_fields || jsonb_build_object('label', label), updated_at = now()
        where id = old.id;
      else
        update sadira.queue_tickets set ticket_token_hash = sadira.sha(token) where id = old.id;
      end if;
      return jsonb_build_object('ok', true, 'token', token, 'queue_number', old.queue_number, 'existing', true);
    end if;
  end if;
  if s.status <> 'open' or s.expires_at <= now() then
    return jsonb_build_object('ok', false, 'error', 'Pendaftaran untuk sesi ini sedang tidak dibuka.');
  end if;
  if s.ticket_mode = 'nama' and label = '' then
    return jsonb_build_object('ok', false, 'error', 'Isi nama orang tua / wali murid.');
  end if;
  if s.last_queue_number >= s.max_tickets then
    return jsonb_build_object('ok', false, 'error', 'Kuota tiket sesi ini sudah penuh. Hubungi petugas sekolah.');
  end if;
  update sadira.queue_sessions set last_queue_number = last_queue_number + 1
  where id = s.id returning last_queue_number into n;
  token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into sadira.queue_tickets (session_id, queue_number, ticket_token_hash, device_key_hash, minimal_parent_fields)
  values (s.id, n, sadira.sha(token), device_hash,
          case when label = '' then '{}'::jsonb else jsonb_build_object('label', label) end)
  returning id into t_id;
  insert into sadira.queue_events (ticket_id, session_id, event_type, actor_user_id) values (t_id, s.id, 'created', null);
  return jsonb_build_object('ok', true, 'token', token, 'queue_number', n);
end;
$$;

create or replace function public.public_ticket_set_label(p_token text, p_label text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  t record;
  label text := sadira.clean_text(p_label, 40);
begin
  if sadira.over_limit('bad-token', '', 30, 600) then
    return jsonb_build_object('ok', false, 'error', 'Terlalu banyak percobaan. Tunggu sebentar.');
  end if;
  if coalesce(p_token, '') !~ '^[0-9a-f]{64}$' then
    perform sadira.hit_limit('bad-token', '', 30, 600);
    return jsonb_build_object('ok', false, 'error', 'Tiket tidak ditemukan atau sudah tidak berlaku.');
  end if;
  if not sadira.hit_limit('ticket-label', left(p_token, 16), 20, 60) then
    return jsonb_build_object('ok', false, 'error', 'Terlalu sering menyimpan. Tunggu sebentar.');
  end if;
  if label = '' then
    return jsonb_build_object('ok', false, 'error', 'Isi nama wali terlebih dahulu.');
  end if;
  select tk.id, tk.status, coalesce(tk.minimal_parent_fields ->> 'label', '') as cur
  into t from sadira.queue_tickets tk where tk.ticket_token_hash = sadira.sha(p_token) for update;
  if not found then
    perform sadira.hit_limit('bad-token', '', 30, 600);
    return jsonb_build_object('ok', false, 'error', 'Tiket tidak ditemukan atau sudah tidak berlaku.');
  end if;
  if t.status not in ('waiting', 'called', 'serving') then
    return jsonb_build_object('ok', false, 'error', 'Tiket sudah tidak aktif.');
  end if;
  if t.cur <> label then
    update sadira.queue_tickets set minimal_parent_fields = minimal_parent_fields || jsonb_build_object('label', label), updated_at = now()
    where id = t.id;
  end if;
  return jsonb_build_object('ok', true, 'label', label, 'changed', t.cur <> label);
end;
$$;

create or replace function public.public_ticket_status(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  t record;
  ahead integer;
  current_no integer;
begin
  if sadira.over_limit('bad-token', '', 30, 600) then
    return jsonb_build_object('ok', false, 'error', 'Terlalu sering memeriksa status. Tunggu sebentar.');
  end if;
  if coalesce(p_token, '') !~ '^[0-9a-f]{64}$' then
    perform sadira.hit_limit('bad-token', '', 30, 600);
    return jsonb_build_object('ok', false, 'error', 'Tiket tidak ditemukan atau sudah tidak berlaku.');
  end if;
  if not sadira.hit_limit('ticket-status', left(p_token, 16), 30, 60) then
    return jsonb_build_object('ok', false, 'error', 'Terlalu sering memeriksa status. Tunggu sebentar.');
  end if;
  select tk.id, tk.session_id, tk.queue_number, tk.status, tk.updated_at, coalesce(tk.minimal_parent_fields ->> 'label', '') as label
  into t from sadira.queue_tickets tk where tk.ticket_token_hash = sadira.sha(p_token);
  if not found then
    perform sadira.hit_limit('bad-token', '', 30, 600);
    return jsonb_build_object('ok', false, 'error', 'Tiket tidak ditemukan atau sudah tidak berlaku.');
  end if;
  perform sadira.expire_if_needed(t.session_id);
  select count(*) into ahead from sadira.queue_tickets x
  where x.session_id = t.session_id and x.status = 'waiting' and x.queue_number < t.queue_number;
  select max(x.queue_number) into current_no from sadira.queue_tickets x
  where x.session_id = t.session_id and x.status in ('called', 'serving');
  return (
    select jsonb_build_object('ok', true, 'ticket', jsonb_build_object(
      'queue_number', t.queue_number, 'status', t.status, 'updated_at', t.updated_at,
      'position', case when t.status = 'waiting' then ahead + 1 else 0 end,
      'current_number', current_no,
      'session_status', qs.status, 'session_date', qs.session_date, 'session_id', qs.id,
      'ticket_mode', qs.ticket_mode, 'label', t.label,
      'class_name', c.class_name, 'school_name', sc.name))
    from sadira.queue_sessions qs
    join sadira.classes c on c.id = qs.class_id
    join sadira.schools sc on sc.id = qs.school_id
    where qs.id = t.session_id
  );
end;
$$;

revoke all on function public.public_ticket_status(text) from public;
grant execute on function public.public_ticket_status(text) to anon, authenticated;

create or replace function public.teacher_session_detail(p_session_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform sadira.require_teacher_session(p_session_id);
  perform sadira.expire_if_needed(p_session_id);
  return (
    select jsonb_build_object(
      'session_id', qs.id, 'class_name', c.class_name, 'academic_year', c.academic_year, 'school_name', s.name,
      'session_date', qs.session_date, 'status', qs.status, 'expires_at', qs.expires_at, 'ticket_mode', qs.ticket_mode,
      'issued', qs.last_queue_number, 'max_tickets', qs.max_tickets,
      'code', case when qs.status in ('open', 'paused') then sc.event_code else null end,
      'tickets', coalesce((
        select jsonb_agg(jsonb_build_object(
          'ticket_id', t.id, 'queue_number', t.queue_number, 'label', coalesce(t.minimal_parent_fields ->> 'label', ''),
          'status', t.status, 'created_at', t.created_at, 'updated_at', t.updated_at) order by t.queue_number)
        from sadira.queue_tickets t where t.session_id = qs.id), '[]'::jsonb))
    from sadira.queue_sessions qs
    join sadira.classes c on c.id = qs.class_id
    join sadira.schools s on s.id = qs.school_id
    left join sadira.queue_session_codes sc on sc.session_id = qs.id
    where qs.id = p_session_id
  );
end;
$$;

revoke all on function public.teacher_session_set_mode(uuid, text) from public, anon;
grant execute on function public.teacher_session_set_mode(uuid, text) to authenticated;
revoke all on function public.public_session_info(uuid, text) from public;
grant execute on function public.public_session_info(uuid, text) to anon, authenticated;
revoke all on function public.public_ticket_create(uuid, text, text, boolean, text) from public;
grant execute on function public.public_ticket_create(uuid, text, text, boolean, text) to anon, authenticated;
revoke all on function public.public_ticket_set_label(text, text) from public;
grant execute on function public.public_ticket_set_label(text, text) to anon, authenticated;
revoke all on function public.teacher_session_detail(uuid) from public;
grant execute on function public.teacher_session_detail(uuid) to authenticated;
