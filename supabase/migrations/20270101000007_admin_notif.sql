create table if not exists edu.admin_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  kind text not null check (kind in ('signup', 'order_new', 'order_submitted', 'play_new', 'play_revoked', 'sadira_signup', 'sadira_order', 'sadira_submitted')),
  user_id uuid references auth.users (id) on delete cascade,
  ref text check (ref is null or char_length(ref) <= 120),
  amount integer,
  label text check (label is null or char_length(label) <= 160)
);
create index if not exists edu_admin_events_at_idx on edu.admin_events (at);
alter table edu.admin_events enable row level security;
revoke all on edu.admin_events from public, anon, authenticated;

create or replace function edu.admin_event(p_kind text, p_user uuid, p_ref text, p_amount integer, p_label text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into edu.admin_events (kind, user_id, ref, amount, label) values (p_kind, p_user, left(p_ref, 120), p_amount, left(p_label, 160));
exception when others then
  raise warning 'admin_event %: %', p_kind, sqlerrm;
end $$;
revoke all on function edu.admin_event(text, uuid, text, integer, text) from public, anon, authenticated;

create or replace function edu.tg_admin_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform edu.admin_event('signup', new.id, null, null, null);
  return null;
end $$;

create or replace function edu.tg_admin_order() returns trigger
language plpgsql security definer set search_path = '' as $$
declare lbl text;
begin
  select coalesce(p.name, (select string_agg(pp.name, ', ' order by pp.name) from edu.order_items i join edu.plans pp on pp.code = i.plan_code where i.order_id = new.id))
    into lbl from (select 1) x left join edu.plans p on p.code = new.plan_code;
  if tg_op = 'INSERT' then
    perform edu.admin_event('order_new', new.user_id, new.reference, new.total_amount, lbl);
  elsif new.status = 'submitted' and old.status is distinct from 'submitted' then
    perform edu.admin_event('order_submitted', new.user_id, new.reference, new.total_amount, coalesce(new.sender_name, lbl));
  end if;
  return null;
end $$;

create or replace function edu.tg_admin_play() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform edu.admin_event('play_new', new.user_id, new.product_id, null, case when new.test then 'Pembelian uji' else new.state end);
  elsif new.state = 'revoked' and old.state is distinct from 'revoked' then
    perform edu.admin_event('play_revoked', new.user_id, new.product_id, null, null);
  end if;
  return null;
end $$;

create or replace function edu.tg_admin_sadira_reg() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and not (new.verification_status = 'pending' and old.verification_status is distinct from 'pending') then return null; end if;
  perform edu.admin_event('sadira_signup', new.user_id, null, null, left(coalesce(new.requested_school_info ->> 'school_name', new.requested_school_info ->> 'name', ''), 160));
  return null;
end $$;

create or replace function edu.tg_admin_sadira_order() returns trigger
language plpgsql security definer set search_path = '' as $$
declare sch text;
begin
  select s.name into sch from sadira.schools s where s.id = new.school_id;
  if tg_op = 'INSERT' then
    perform edu.admin_event('sadira_order', new.requested_by, new.reference, new.total_amount, sch);
  elsif new.status = 'submitted' and old.status is distinct from 'submitted' then
    perform edu.admin_event('sadira_submitted', new.requested_by, new.reference, new.total_amount, sch);
  end if;
  return null;
end $$;

revoke all on function edu.tg_admin_signup(), edu.tg_admin_order(), edu.tg_admin_play(), edu.tg_admin_sadira_reg(), edu.tg_admin_sadira_order() from public, anon, authenticated;

drop trigger if exists edu_admin_signup on auth.users;
create trigger edu_admin_signup after insert on auth.users for each row execute function edu.tg_admin_signup();
drop trigger if exists edu_admin_order on edu.orders;
create constraint trigger edu_admin_order after insert or update of status on edu.orders deferrable initially deferred for each row execute function edu.tg_admin_order();
drop trigger if exists edu_admin_play on edu.play_purchases;
create trigger edu_admin_play after insert or update of state on edu.play_purchases for each row execute function edu.tg_admin_play();

do $$ begin
  if to_regclass('sadira.teacher_registrations') is not null then
    drop trigger if exists edu_admin_sadira_reg on sadira.teacher_registrations;
    create trigger edu_admin_sadira_reg after insert or update of verification_status on sadira.teacher_registrations for each row execute function edu.tg_admin_sadira_reg();
  end if;
  if to_regclass('sadira.payment_orders') is not null then
    drop trigger if exists edu_admin_sadira_order on sadira.payment_orders;
    create trigger edu_admin_sadira_order after insert or update of status on sadira.payment_orders for each row execute function edu.tg_admin_sadira_order();
  end if;
end $$;

create or replace function public.server_admin_notif(p_actor_email text, p_action text, p_args jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a bigint; lim int; items jsonb; last bigint;
begin
  if p_action <> 'feed' then return jsonb_build_object('error', 'action'); end if;
  a := nullif(p_args ->> 'after', '')::bigint;
  lim := least(greatest(coalesce((p_args ->> 'limit')::int, 30), 1), 50);
  if a is null then
    delete from edu.admin_events where at < now() - interval '90 days';
  end if;
  select coalesce(jsonb_agg(x order by x.id), '[]'::jsonb) into items from (
    select e.id, e.at, e.kind, e.ref, e.amount, e.label, u.email,
      (e.kind = 'signup' and not exists (select 1 from edu.trial_reviews t where t.user_id = e.user_id) and not exists (select 1 from edu.subscriptions s where s.user_id = e.user_id)) as review
    from edu.admin_events e left join auth.users u on u.id = e.user_id
    where a is null or e.id > a
    order by case when a is null then -e.id else e.id end
    limit lim
  ) x;
  select coalesce(max(id), 0) into last from edu.admin_events;
  return jsonb_build_object('ok', true, 'items', items, 'last_id', last);
end $$;
revoke all on function public.server_admin_notif(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_admin_notif(text, text, jsonb) to service_role;
