do $$ begin
  create extension if not exists pg_net with schema extensions;
exception when others then
  raise notice 'pg_net belum aktif: aktifkan di Dashboard > Database > Extensions agar kabar admin terkirim realtime';
end $$;

create table if not exists edu.notify_cfg (
  k text primary key check (k in ('url', 'secret')),
  v text not null check (char_length(v) between 16 and 300)
);
alter table edu.notify_cfg enable row level security;
revoke all on edu.notify_cfg from public, anon, authenticated;

create table if not exists edu.admin_events (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('signup', 'order_new', 'order_submitted', 'order_paid', 'play_purchase', 'sadira_register', 'sadira_payment', 'sub_ended')),
  title text not null check (char_length(title) <= 120),
  body text not null default '' check (char_length(body) <= 300),
  ref text not null check (char_length(ref) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (kind, ref)
);
create index if not exists edu_admin_events_created_idx on edu.admin_events (created_at desc);
alter table edu.admin_events enable row level security;
revoke all on edu.admin_events from public, anon, authenticated;

create or replace function edu.emit_event(p_kind text, p_title text, p_body text, p_ref text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  ev edu.admin_events;
  u text;
  s text;
begin
  insert into edu.admin_events (kind, title, body, ref)
  values (p_kind, left(p_title, 120), left(coalesce(p_body, ''), 300), left(p_ref, 80))
  on conflict (kind, ref) do nothing
  returning * into ev;
  if ev.id is null then
    return;
  end if;
  select v into u from edu.notify_cfg where k = 'url';
  select v into s from edu.notify_cfg where k = 'secret';
  if u is null or s is null then
    return;
  end if;
  begin
    perform net.http_post(
      url := u,
      body := jsonb_build_object('id', ev.id, 'kind', ev.kind, 'title', ev.title, 'body', ev.body, 'ref', ev.ref, 'at', ev.created_at),
      headers := jsonb_build_object('Content-Type', 'application/json', 'X-Notify-Key', s),
      timeout_milliseconds := 3000
    );
  exception when others then
    null;
  end;
exception when others then
  null;
end;
$$;
revoke all on function edu.emit_event(text, text, text, text) from public, anon, authenticated;

create or replace function edu.ev_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform edu.emit_event('signup', 'Pendaftar baru',
    coalesce(new.email, '(tanpa email)') || coalesce(' · ' || nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), ''),
    new.id::text);
  return new;
end;
$$;
drop trigger if exists edu_ev_signup on auth.users;
create trigger edu_ev_signup after insert on auth.users for each row execute function edu.ev_signup();

create or replace function edu.ev_order() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  who text;
  k text;
  t text;
begin
  if tg_op = 'INSERT' then
    k := 'order_new'; t := 'Tagihan paket baru';
  elsif new.status = 'submitted' and old.status is distinct from 'submitted' then
    k := 'order_submitted'; t := 'Pembayaran menunggu verifikasi';
  elsif new.status = 'paid' and old.status is distinct from 'paid' then
    k := 'order_paid'; t := 'Paket berbayar aktif';
  else
    return new;
  end if;
  select u.email into who from auth.users u where u.id = new.user_id;
  perform edu.emit_event(k, t,
    new.reference || ' · ' || new.plan_code || ' · ' || coalesce(who, '-') || ' · Rp ' || replace(to_char(new.total_amount, 'FM999,999,999'), ',', '.'),
    new.id::text);
  return new;
end;
$$;
drop trigger if exists edu_ev_order on edu.orders;
create trigger edu_ev_order after insert or update of status on edu.orders for each row execute function edu.ev_order();

create or replace function edu.ev_play() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  who text;
begin
  if new.state not in ('active', 'grace') then
    return new;
  end if;
  select u.email into who from auth.users u where u.id = new.user_id;
  perform edu.emit_event('play_purchase', 'Pembelian lewat Google Play', new.product_id || ' · ' || coalesce(who, '-'), left(new.token_hash, 24));
  return new;
end;
$$;
drop trigger if exists edu_ev_play on edu.play_purchases;
create trigger edu_ev_play after insert or update of state on edu.play_purchases for each row execute function edu.ev_play();

create or replace function edu.ev_sadira_register() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  nm text;
begin
  select p.display_name into nm from sadira.profiles p where p.user_id = new.user_id;
  perform edu.emit_event('sadira_register', 'Pendaftar guru SADIRA PRO', coalesce(nm, '-'), new.id::text);
  return new;
end;
$$;
drop trigger if exists edu_ev_sadira_register on sadira.teacher_registrations;
create trigger edu_ev_sadira_register after insert on sadira.teacher_registrations for each row execute function edu.ev_sadira_register();

create or replace function edu.ev_sadira_payment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'submitted' and old.status is distinct from 'submitted' then
    perform edu.emit_event('sadira_payment', 'Pembayaran SADIRA PRO menunggu verifikasi',
      new.reference || ' · Rp ' || replace(to_char(new.total_amount, 'FM999,999,999'), ',', '.'), new.id::text);
  end if;
  return new;
end;
$$;
drop trigger if exists edu_ev_sadira_payment on sadira.payment_orders;
create trigger edu_ev_sadira_payment after update of status on sadira.payment_orders for each row execute function edu.ev_sadira_payment();

create index if not exists edu_subs_ends_idx on edu.subscriptions (ends_at);

create or replace function edu.sweep_expired() returns integer
language plpgsql volatile security definer set search_path = '' as $$
declare
  r record;
  n integer := 0;
begin
  for r in
    select s.id, s.plan_code, s.ends_at, coalesce(u.email, sc.name, '-') as who
    from edu.subscriptions s
    left join auth.users u on u.id = s.user_id
    left join edu.schools sc on sc.id = s.school_id
    where s.ends_at <= now() and s.ends_at > now() - interval '3 days'
      and not exists (
        select 1 from edu.subscriptions t
        where t.id <> s.id and t.ends_at > now()
          and ((s.user_id is not null and t.user_id = s.user_id) or (s.school_id is not null and t.school_id = s.school_id)))
      and not exists (select 1 from edu.admin_events e where e.kind = 'sub_ended' and e.ref = 'sub:' || s.id::text)
    order by s.ends_at
    limit 50
  loop
    perform edu.emit_event('sub_ended', 'Masa langganan habis',
      r.who || ' · ' || r.plan_code || ' · berakhir ' || to_char(r.ends_at at time zone 'Asia/Jakarta', 'DD-MM-YYYY'), 'sub:' || r.id::text);
    n := n + 1;
  end loop;
  return n;
end;
$$;
revoke all on function edu.sweep_expired() from public, anon, authenticated;

create or replace function public.server_edu_notify(p_actor_email text, p_action text, p_args jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  actor text := lower(btrim(coalesce(p_actor_email, '')));
  n integer;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Akses server ditolak.' using errcode = '42501';
  end if;
  if char_length(actor) > 200 or actor !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Identitas admin tidak valid.' using errcode = '22023';
  end if;
  if p_action = 'sweep' then
    n := edu.sweep_expired();
    delete from edu.admin_events where created_at < now() - interval '120 days';
    return jsonb_build_object('ended', n, 'events', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'kind', x.kind, 'title', x.title, 'body', x.body, 'ref', x.ref, 'at', x.created_at) order by x.created_at)
      from (select id, kind, title, body, ref, created_at from edu.admin_events where created_at > now() - interval '2 hours' order by created_at desc limit 50) x
    ), '[]'::jsonb));
  end if;
  raise exception 'Aksi tidak dikenal.' using errcode = '22023';
end;
$$;
revoke all on function public.server_edu_notify(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_edu_notify(text, text, jsonb) to service_role;
