create or replace function public.public_session_pulse(p_session_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  s record;
  r jsonb;
begin
  select qs.status, qs.expires_at into s from sadira.queue_sessions qs where qs.id = p_session_id;
  if not found then
    return jsonb_build_object('ok', false);
  end if;
  select jsonb_build_object(
    'ok', true,
    'status', case when s.status in ('draft', 'open', 'paused') and s.expires_at <= now() then 'expired' else s.status end,
    'v', coalesce(floor(extract(epoch from max(t.updated_at)) * 1000)::bigint, 0),
    'n', count(t.id),
    'waiting', coalesce(jsonb_agg(t.queue_number order by t.queue_number) filter (where t.status = 'waiting'), '[]'::jsonb),
    'called', coalesce(jsonb_agg(t.queue_number order by t.queue_number) filter (where t.status = 'called'), '[]'::jsonb),
    'serving', coalesce(jsonb_agg(t.queue_number order by t.queue_number) filter (where t.status = 'serving'), '[]'::jsonb)
  ) into r
  from sadira.queue_tickets t
  where t.session_id = p_session_id;
  return r;
end;
$$;

revoke all on function public.public_session_pulse(uuid) from public;
grant execute on function public.public_session_pulse(uuid) to anon, authenticated;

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
  select tk.id, tk.session_id, tk.queue_number, tk.status, tk.updated_at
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
