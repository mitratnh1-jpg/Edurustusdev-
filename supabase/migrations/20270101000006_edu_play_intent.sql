alter table edu.play_products add column if not exists base_plan_id text;
alter table edu.play_products drop constraint if exists play_products_base_plan_check;
alter table edu.play_products add constraint play_products_base_plan_check check (base_plan_id is null or base_plan_id ~ '^[a-z0-9][a-z0-9-]{0,62}$');
alter table edu.play_products alter column billing set default 'prepaid';

create table if not exists edu.play_intents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null references edu.play_products (product_id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '3 days',
  used_at timestamptz,
  token_hash text unique check (token_hash is null or token_hash ~ '^[0-9a-f]{64}$')
);
create index if not exists edu_play_intents_user_idx on edu.play_intents (user_id, product_id, created_at desc);
alter table edu.play_intents enable row level security;
revoke all on edu.play_intents from public, anon, authenticated;

create or replace function public.server_play(p_actor_email text, p_action text, p_args jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  a jsonb := coalesce(p_args, '{}'::jsonb);
  h text := lower(coalesce(a ->> 'token_hash', ''));
  lh text := lower(nullif(a ->> 'linked_hash', ''));
  st text := a ->> 'state';
  uid uuid;
  cur edu.play_purchases;
  pr edu.play_products;
  pl edu.plans;
  ni edu.play_intents;
  en timestamptz;
  sa timestamptz;
  gk text;
  live boolean;
  lineage boolean := false;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Akses server ditolak.' using errcode = '42501';
  end if;

  if p_action = 'config' then
    uid := nullif(a ->> 'user_id', '')::uuid;
    return jsonb_build_object(
      'on', coalesce((select v from edu.meta where k = 'play_billing_on'), 0) = 1,
      'products', coalesce((select jsonb_agg(jsonb_build_object('id', x.product_id, 'plan', x.plan_code, 'name', p.name, 'billing', x.billing, 'base_plan', x.base_plan_id,
          'features', to_jsonb(edu.expand(p.features)), 'students_cap', p.students_cap, 'submissions_month', p.submissions_month, 'storage_mb', p.storage_mb) order by x.sort, x.product_id)
        from edu.play_products x join edu.plans p on p.code = x.plan_code
        where x.active and p.seats = 1), '[]'::jsonb),
      'mine', case when uid is null then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('product', q.product_id, 'name', p.name, 'state', q.state,
          'auto_renew', q.auto_renew, 'billing', coalesce(x.billing, case when q.auto_renew then 'auto' else 'prepaid' end), 'ends_at', q.ends_at, 'test', q.test) order by q.synced_at desc)
        from (select * from edu.play_purchases where user_id = uid order by synced_at desc limit 10) q join edu.plans p on p.code = q.plan_code
        left join edu.play_products x on x.product_id = q.product_id), '[]'::jsonb) end);
  end if;

  if p_action = 'intent' then
    uid := nullif(a ->> 'user_id', '')::uuid;
    if uid is null or not exists (select 1 from auth.users where id = uid) then
      return jsonb_build_object('ok', false, 'error', 'user');
    end if;
    if coalesce((select v from edu.meta where k = 'play_billing_on'), 0) <> 1 then
      return jsonb_build_object('ok', false, 'error', 'off');
    end if;
    select x.* into pr from edu.play_products x join edu.plans p on p.code = x.plan_code
    where x.product_id = a ->> 'product_id' and x.active and p.seats = 1;
    if pr.product_id is null then
      return jsonb_build_object('ok', false, 'error', 'product');
    end if;
    perform pg_advisory_xact_lock(hashtext('edu-play-intent'), hashtext(uid::text));
    if (select count(*) from edu.play_intents where user_id = uid and created_at > now() - interval '1 day') >= 20 then
      return jsonb_build_object('ok', false, 'error', 'limit');
    end if;
    delete from edu.play_intents where user_id = uid and used_at is null and expires_at < now();
    insert into edu.play_intents (user_id, product_id) values (uid, pr.product_id) returning * into ni;
    return jsonb_build_object('ok', true, 'intent', ni.id, 'expires_at', ni.expires_at);
  end if;

  if h !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('ok', false, 'error', 'token');
  end if;
  perform pg_advisory_xact_lock(hashtext('edu-play'), hashtext(h));
  select * into cur from edu.play_purchases where token_hash = h;

  if p_action = 'ack' then
    update edu.play_purchases set acknowledged = true, synced_at = now() where token_hash = h;
    return jsonb_build_object('ok', found);
  end if;

  if p_action <> 'apply' then
    raise exception 'Aksi tidak dikenal.' using errcode = '22023';
  end if;
  if st is null or st not in ('pending', 'active', 'grace', 'canceled', 'on_hold', 'paused', 'expired', 'revoked') then
    return jsonb_build_object('ok', false, 'error', 'state');
  end if;
  uid := nullif(a ->> 'user_id', '')::uuid;
  if cur.token_hash is not null and uid is not null and cur.user_id <> uid then
    return jsonb_build_object('ok', false, 'error', 'owner');
  end if;
  if cur.token_hash is null and uid is null then
    return jsonb_build_object('ok', false, 'error', 'unknown');
  end if;
  uid := coalesce(cur.user_id, uid);
  if not exists (select 1 from auth.users where id = uid) then
    return jsonb_build_object('ok', false, 'error', 'user');
  end if;

  select * into pr from edu.play_products where product_id = coalesce(a ->> 'product_id', cur.product_id);
  if pr.product_id is null or (cur.token_hash is null and not pr.active) then
    return jsonb_build_object('ok', false, 'error', 'product');
  end if;
  select * into pl from edu.plans where code = pr.plan_code;
  if pl.seats <> 1 then
    return jsonb_build_object('ok', false, 'error', 'product');
  end if;
  if cur.token_hash is null and pr.base_plan_id is not null and pr.base_plan_id is distinct from nullif(a ->> 'base_plan_id', '') then
    return jsonb_build_object('ok', false, 'error', 'product');
  end if;

  en := nullif(a ->> 'ends_at', '')::timestamptz;
  sa := least(coalesce(nullif(a ->> 'starts_at', '')::timestamptz, now()), now());

  if cur.token_hash is null then
    lineage := lh is not null and lh <> h and exists (select 1 from edu.play_purchases where token_hash = lh and user_id = uid);
    if nullif(a ->> 'intent', '') is not null then
      select * into ni from edu.play_intents
      where id = (case when (a ->> 'intent') ~ '^[0-9a-f-]{36}$' then (a ->> 'intent')::uuid end)
        and user_id = uid and product_id = pr.product_id and used_at is null and expires_at > now() and created_at <= sa + interval '10 minutes'
      for update;
    else
      select * into ni from edu.play_intents
      where user_id = uid and product_id = pr.product_id and used_at is null and expires_at > now() and created_at <= sa + interval '10 minutes'
      order by created_at desc limit 1 for update;
    end if;
    if ni.id is null and not lineage then
      return jsonb_build_object('ok', false, 'error', 'intent');
    end if;
  end if;

  live := st in ('active', 'grace', 'canceled') and en is not null and en > now();

  insert into edu.play_purchases as q (token_hash, user_id, product_id, base_plan_id, plan_code, state, auto_renew, starts_at, ends_at, acknowledged, linked_hash, order_ref, test, synced_at)
  values (h, uid, pr.product_id, left(nullif(a ->> 'base_plan_id', ''), 100), pr.plan_code, st, coalesce((a ->> 'auto_renew')::boolean, false), sa, en,
    coalesce((a ->> 'acknowledged')::boolean, false), lh, left(nullif(a ->> 'order_ref', ''), 80), coalesce((a ->> 'test')::boolean, false), now())
  on conflict (token_hash) do update set product_id = excluded.product_id, base_plan_id = excluded.base_plan_id, plan_code = excluded.plan_code,
    state = excluded.state, auto_renew = excluded.auto_renew, starts_at = coalesce(q.starts_at, excluded.starts_at), ends_at = excluded.ends_at,
    acknowledged = q.acknowledged or excluded.acknowledged, linked_hash = coalesce(excluded.linked_hash, q.linked_hash),
    order_ref = coalesce(excluded.order_ref, q.order_ref), test = excluded.test, synced_at = now();

  if ni.id is not null then
    update edu.play_intents set used_at = now(), token_hash = h where id = ni.id;
  end if;

  gk := 'gp-' || substr(h, 1, 40);
  if live then
    update edu.subscriptions set plan_code = pr.plan_code, ends_at = en where grant_key = gk;
    if not found then
      insert into edu.subscriptions (user_id, plan_code, starts_at, ends_at, grant_key, actor_email, note, source)
      values (uid, pr.plan_code, sa, en, gk, 'google_play', 'Google Play', 'google_play');
    end if;
  else
    update edu.subscriptions set starts_at = least(starts_at, now() - interval '1 second'), ends_at = least(ends_at, now()) where grant_key = gk and ends_at > now();
  end if;

  if lh is not null and lh <> h then
    update edu.subscriptions s set starts_at = least(s.starts_at, now() - interval '1 second'), ends_at = least(s.ends_at, now())
    where s.grant_key = 'gp-' || substr(lh, 1, 40) and s.user_id = uid and s.ends_at > now();
    update edu.play_purchases set state = 'expired', synced_at = now() where token_hash = lh and user_id = uid and state <> 'expired';
  end if;

  if cur.token_hash is null or cur.state is distinct from st or cur.ends_at is distinct from en then
    insert into edu.audit (actor, action, user_id, detail)
    values ('google_play', 'play_' || st, uid, jsonb_build_object('product', pr.product_id, 'plan', pr.plan_code, 'ends_at', en, 'test', coalesce((a ->> 'test')::boolean, false),
      'claim', case when cur.token_hash is not null then null when ni.id is not null then 'intent' else 'lineage' end));
  end if;

  return jsonb_build_object('ok', true, 'access', live, 'state', st, 'ends_at', en, 'user_id', uid,
    'acknowledged', coalesce(cur.acknowledged, false) or coalesce((a ->> 'acknowledged')::boolean, false));
end;
$$;

revoke all on function public.server_play(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_play(text, text, jsonb) to service_role;
