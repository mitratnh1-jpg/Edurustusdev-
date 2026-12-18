create table if not exists edu.play_products (
  product_id text primary key check (product_id ~ '^[a-z0-9][a-z0-9._]{0,98}[a-z0-9]$'),
  plan_code text not null references edu.plans (code),
  billing text not null default 'auto' check (billing in ('auto', 'prepaid')),
  active boolean not null default false,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists edu.play_purchases (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null check (char_length(product_id) <= 100),
  base_plan_id text check (base_plan_id is null or char_length(base_plan_id) <= 100),
  plan_code text not null references edu.plans (code),
  state text not null check (state in ('pending', 'active', 'grace', 'canceled', 'on_hold', 'paused', 'expired', 'revoked')),
  auto_renew boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  acknowledged boolean not null default false,
  linked_hash text check (linked_hash is null or linked_hash ~ '^[0-9a-f]{64}$'),
  order_ref text check (order_ref is null or char_length(order_ref) <= 80),
  test boolean not null default false,
  synced_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists edu_play_purchases_user_idx on edu.play_purchases (user_id, synced_at desc);

alter table edu.subscriptions add column if not exists source text not null default 'web';
alter table edu.subscriptions drop constraint if exists subscriptions_source_check;
alter table edu.subscriptions add constraint subscriptions_source_check check (source in ('web', 'google_play'));

alter table edu.play_products enable row level security;
alter table edu.play_purchases enable row level security;
revoke all on edu.play_products from public, anon, authenticated;
revoke all on edu.play_purchases from public, anon, authenticated;

insert into edu.meta (k, v) values ('play_billing_on', 0) on conflict (k) do nothing;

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
  en timestamptz;
  sa timestamptz;
  gk text;
  live boolean;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Akses server ditolak.' using errcode = '42501';
  end if;

  if p_action = 'config' then
    uid := nullif(a ->> 'user_id', '')::uuid;
    return jsonb_build_object(
      'on', coalesce((select v from edu.meta where k = 'play_billing_on'), 0) = 1,
      'products', coalesce((select jsonb_agg(jsonb_build_object('id', x.product_id, 'plan', x.plan_code, 'name', p.name, 'billing', x.billing,
          'features', to_jsonb(edu.expand(p.features)), 'students_cap', p.students_cap, 'submissions_month', p.submissions_month, 'storage_mb', p.storage_mb) order by x.sort, x.product_id)
        from edu.play_products x join edu.plans p on p.code = x.plan_code
        where x.active and p.seats = 1), '[]'::jsonb),
      'mine', case when uid is null then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('product', q.product_id, 'name', p.name, 'state', q.state,
          'auto_renew', q.auto_renew, 'ends_at', q.ends_at, 'test', q.test) order by q.synced_at desc)
        from (select * from edu.play_purchases where user_id = uid order by synced_at desc limit 10) q join edu.plans p on p.code = q.plan_code), '[]'::jsonb) end);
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

  en := nullif(a ->> 'ends_at', '')::timestamptz;
  sa := least(coalesce(nullif(a ->> 'starts_at', '')::timestamptz, now()), now());
  live := st in ('active', 'grace', 'canceled') and en is not null and en > now();

  insert into edu.play_purchases as q (token_hash, user_id, product_id, base_plan_id, plan_code, state, auto_renew, starts_at, ends_at, acknowledged, linked_hash, order_ref, test, synced_at)
  values (h, uid, pr.product_id, left(nullif(a ->> 'base_plan_id', ''), 100), pr.plan_code, st, coalesce((a ->> 'auto_renew')::boolean, false), sa, en,
    coalesce((a ->> 'acknowledged')::boolean, false), lh, left(nullif(a ->> 'order_ref', ''), 80), coalesce((a ->> 'test')::boolean, false), now())
  on conflict (token_hash) do update set product_id = excluded.product_id, base_plan_id = excluded.base_plan_id, plan_code = excluded.plan_code,
    state = excluded.state, auto_renew = excluded.auto_renew, starts_at = coalesce(q.starts_at, excluded.starts_at), ends_at = excluded.ends_at,
    acknowledged = q.acknowledged or excluded.acknowledged, linked_hash = coalesce(excluded.linked_hash, q.linked_hash),
    order_ref = coalesce(excluded.order_ref, q.order_ref), test = excluded.test, synced_at = now();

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
    values ('google_play', 'play_' || st, uid, jsonb_build_object('product', pr.product_id, 'plan', pr.plan_code, 'ends_at', en, 'test', coalesce((a ->> 'test')::boolean, false)));
  end if;

  return jsonb_build_object('ok', true, 'access', live, 'state', st, 'ends_at', en, 'user_id', uid,
    'acknowledged', coalesce(cur.acknowledged, false) or coalesce((a ->> 'acknowledged')::boolean, false));
end;
$$;

revoke all on function public.server_play(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_play(text, text, jsonb) to service_role;
