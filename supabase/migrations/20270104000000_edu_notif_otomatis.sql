do $$ begin
  create extension if not exists pg_net with schema extensions;
exception when others then
  raise notice 'pg_net belum aktif: aktifkan di Dashboard > Database > Extensions agar kabar admin terkirim realtime';
end $$;

create or replace function public.server_edu_notify(p_actor_email text, p_action text, p_args jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  actor text := lower(btrim(coalesce(p_actor_email, '')));
  n integer;
  hu text := btrim(coalesce(p_args ->> 'url', ''));
  hs text := btrim(coalesce(p_args ->> 'secret', ''));
  net_ok boolean;
  cfg_ok boolean;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Akses server ditolak.' using errcode = '42501';
  end if;
  if char_length(actor) > 200 or actor !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Identitas admin tidak valid.' using errcode = '22023';
  end if;
  if p_action = 'sweep' then
    if hu ~ '^https://[a-z0-9.-]{3,200}/api/edu/notify$' and hs ~ '^[A-Za-z0-9_-]{16,200}$' then
      insert into edu.notify_cfg (k, v) values ('url', hu), ('secret', hs)
      on conflict (k) do update set v = excluded.v where edu.notify_cfg.v is distinct from excluded.v;
    end if;
    net_ok := exists (select 1 from pg_catalog.pg_extension where extname = 'pg_net');
    cfg_ok := exists (select 1 from edu.notify_cfg where k = 'url') and exists (select 1 from edu.notify_cfg where k = 'secret');
    n := edu.sweep_expired();
    delete from edu.admin_events where created_at < now() - interval '120 days';
    return jsonb_build_object('ended', n, 'hook', jsonb_build_object('pg_net', net_ok, 'cfg', cfg_ok), 'events', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'kind', x.kind, 'title', x.title, 'body', x.body, 'ref', x.ref, 'at', x.created_at) order by x.created_at)
      from (select id, kind, title, body, ref, created_at from edu.admin_events where created_at > now() - interval '2 hours' order by created_at desc limit 50) x
    ), '[]'::jsonb));
  end if;
  raise exception 'Aksi tidak dikenal.' using errcode = '22023';
end;
$$;
revoke all on function public.server_edu_notify(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_edu_notify(text, text, jsonb) to service_role;
