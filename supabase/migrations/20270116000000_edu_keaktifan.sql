create table if not exists edu.aktivitas_hari (
  user_id uuid not null references auth.users (id) on delete cascade,
  hari date not null,
  app text not null check (app in ('hadir', 'sadira', 'lesson-planner', 'assessment-studio', 'learning-media-studio', 'quiz-studio', 'worksheet-studio', 'game-studio', 'kelas-langsung', 'pustaka', 'studio')),
  primary key (user_id, hari, app)
);
create index if not exists edu_aktivitas_hari_idx on edu.aktivitas_hari (hari);
create table if not exists edu.aktivitas (
  user_id uuid primary key references auth.users (id) on delete cascade,
  terakhir date not null,
  apps text[] not null default '{}'
);
create table if not exists edu.aktivitas_jalan (
  satu boolean primary key default true check (satu),
  at timestamptz not null
);
create table if not exists edu.email_ajakan (
  user_id uuid primary key references auth.users (id) on delete cascade,
  dikirimi_at timestamptz,
  tolak_at timestamptz
);
alter table edu.aktivitas_hari enable row level security;
alter table edu.aktivitas enable row level security;
alter table edu.aktivitas_jalan enable row level security;
alter table edu.email_ajakan enable row level security;
revoke all on edu.aktivitas_hari, edu.aktivitas, edu.aktivitas_jalan, edu.email_ajakan from public, anon, authenticated;

create or replace function edu.hari_wib(p_at timestamptz) returns date
language sql immutable set search_path = '' as $$ select (p_at at time zone 'Asia/Jakarta')::date $$;

create or replace function edu.keaktifan() returns table (user_id uuid, email text, created_at timestamptz, kelompok text, hari30 integer, terakhir date, apps text[], dikirimi_at timestamptz, tolak_at timestamptz, boleh boolean)
language sql stable security definer set search_path = '' as $$
  select u.id, lower(u.email), u.created_at,
    case when h.n >= 4 then 'sering' when h.n >= 1 then 'sesekali' when a.user_id is not null then 'pasif'
         when u.created_at > now() - interval '7 days' then 'baru' else 'belum' end,
    coalesce(h.n, 0)::integer, a.terakhir, coalesce(a.apps, '{}'), e.dikirimi_at, e.tolak_at,
    e.tolak_at is null and (e.dikirimi_at is null or e.dikirimi_at < now() - interval '30 days')
      and not exists (select 1 from edu.trial_reviews r where r.user_id = u.id and r.status = 'rejected')
  from auth.users u
  left join (select d.user_id, count(distinct d.hari) n from edu.aktivitas_hari d
             where d.hari > edu.hari_wib(now()) - 30 group by 1) h on h.user_id = u.id
  left join edu.aktivitas a on a.user_id = u.id
  left join edu.email_ajakan e on e.user_id = u.id
  where u.email is not null and u.email_confirmed_at is not null
    and not exists (select 1 from edu.accounts c where c.user_id = u.id and c.suspended_at is not null)
$$;

create or replace function public.server_edu_keaktifan(p_actor_email text, p_action text, p_args jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  a jsonb := coalesce(p_args, '{}'::jsonb);
  actor text := lower(btrim(coalesce(p_actor_email, '')));
  k text := coalesce(a ->> 'kelompok', 'belum');
  q text := btrim(coalesce(a ->> 'q', ''));
  pg integer := coalesce((a ->> 'page')::integer, 0);
  lim integer := 25;
  sejak date;
  besok date := edu.hari_wib(now()) + 1;
  ids uuid[];
  n integer;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Akses server ditolak.' using errcode = '42501';
  end if;
  if char_length(actor) > 200 or actor !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Identitas admin tidak valid.' using errcode = '22023';
  end if;
  if k not in ('sering', 'sesekali', 'pasif', 'belum', 'baru') or pg not between 0 and 1000 or char_length(q) > 100 then
    raise exception 'Filter tidak valid.' using errcode = '22023';
  end if;

  if p_action = 'catat' then
    if jsonb_typeof(coalesce(a -> 'rows', '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(a -> 'rows', '[]'::jsonb)) > 1000 then
      raise exception 'Data tidak valid.' using errcode = '22023';
    end if;
    sejak := coalesce((a ->> 'sejak')::date, date '2000-01-01');
    with hadir as (
      select c.user_id, c.created_at at from public.classes c
      union all select s.user_id, s.created_at from public.students s
      union all select s.user_id, s.created_at from public.attendance_sessions s
      union all select s.user_id, r.updated_at from public.attendance_records r join public.attendance_sessions s on s.id = r.session_id
      union all select g.user_id, g.updated_at from public.grades g
      union all select j.user_id, j.created_at from public.journals j
      union all select f.user_id, f.created_at from public.finances f
      union all select t.user_id, t.updated_at from public.teaching_schedules t
    ), semua as (
      select x.u as user_id, x.h as hari, x.a as app
        from jsonb_to_recordset(coalesce(a -> 'rows', '[]'::jsonb)) as x (u uuid, h date, a text)
        where x.a in ('lesson-planner', 'assessment-studio', 'learning-media-studio', 'quiz-studio', 'worksheet-studio', 'game-studio', 'kelas-langsung', 'pustaka', 'studio')
      union select h.user_id, edu.hari_wib(h.at), 'hadir' from hadir h
        where coalesce((a ->> 'cloud')::boolean, false) and h.at >= sejak::timestamp at time zone 'Asia/Jakarta'
      union select s.created_by, edu.hari_wib(s.created_at), 'sadira' from sadira.queue_sessions s
        where coalesce((a ->> 'cloud')::boolean, false) and s.created_by is not null and s.created_at >= sejak::timestamp at time zone 'Asia/Jakarta'
    ), sah as (
      select distinct s.user_id, s.hari, s.app from semua s join auth.users u on u.id = s.user_id
      where s.hari between date '2020-01-01' and besok
    ), harian as (
      insert into edu.aktivitas_hari (user_id, hari, app)
      select user_id, hari, app from sah where hari > besok - 41 on conflict do nothing
    )
    insert into edu.aktivitas as t (user_id, terakhir, apps)
    select user_id, max(hari), array_agg(distinct app order by app) from sah group by user_id
    on conflict (user_id) do update set terakhir = greatest(t.terakhir, excluded.terakhir),
      apps = (select array_agg(distinct x order by x) from unnest(t.apps || excluded.apps) x);
    get diagnostics n = row_count;
    if coalesce((a ->> 'selesai')::boolean, false) then
      delete from edu.aktivitas_hari where hari <= besok - 41;
      insert into edu.aktivitas_jalan as j (at) values (now()) on conflict (satu) do update set at = excluded.at;
    end if;
    return jsonb_build_object('ok', true, 'guru', n);

  elsif p_action = 'daftar' then
    return (with semua as materialized (select * from edu.keaktifan()),
      cocok as (select s.*, left(coalesce(nullif(u.raw_user_meta_data ->> 'full_name', ''), u.raw_user_meta_data ->> 'name', ''), 80) as nama
        from semua s join auth.users u on u.id = s.user_id
        where s.kelompok = k and (q = '' or s.email like lower(edu.like_q(q))
          or coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', '') ilike edu.like_q(q))),
      hal as (select * from cocok order by terakhir desc nulls last, created_at desc, user_id limit lim offset pg * lim)
      select jsonb_build_object(
        'dihitung', (select j.at from edu.aktivitas_jalan j),
        'jumlah', (select coalesce(jsonb_object_agg(x.kelompok, x.n), '{}'::jsonb) from (select kelompok, count(*) n from semua group by 1) x),
        'belum_konfirmasi', (select count(*) from auth.users u where u.email_confirmed_at is null),
        'total', (select count(*) from cocok), 'page', pg, 'limit', lim,
        'bisa_dikirimi', (select count(*) from semua where kelompok = k and boleh),
        'rows', coalesce((select jsonb_agg(jsonb_build_object('user_id', h.user_id, 'email', h.email, 'name', h.nama, 'created_at', h.created_at,
            'hari30', h.hari30, 'terakhir', h.terakhir, 'apps', h.apps, 'dikirimi_at', h.dikirimi_at, 'tolak', h.tolak_at is not null, 'boleh', h.boleh)
            order by h.terakhir desc nulls last, h.created_at desc, h.user_id) from hal h), '[]'::jsonb)));

  elsif p_action = 'alamat' then
    if not exists (select 1 from edu.aktivitas_jalan) then
      raise exception 'Keaktifan belum dihitung.' using errcode = '22023';
    end if;
    return (with boleh as materialized (select x.user_id, x.email, x.created_at from edu.keaktifan() x where x.kelompok = k and x.boleh)
      select jsonb_build_object('sisa', (select count(*) from boleh),
        'rows', coalesce((select jsonb_agg(jsonb_build_object('user_id', b.user_id, 'email', b.email)) from
          (select * from boleh order by created_at desc, user_id limit 50) b), '[]'::jsonb)));

  elsif p_action in ('tandai', 'batal', 'tolak', 'terima') then
    if jsonb_typeof(a -> 'user_ids') is distinct from 'array' or jsonb_array_length(a -> 'user_ids') not between 1 and 50 then
      raise exception 'Daftar akun tidak valid.' using errcode = '22023';
    end if;
    select array_agg(distinct u.id) into ids from jsonb_array_elements_text(a -> 'user_ids') x join auth.users u on u.id = x::uuid;
    insert into edu.email_ajakan as e (user_id, dikirimi_at, tolak_at)
    select x, case when p_action = 'tandai' then now() end, case when p_action = 'tolak' then now() end from unnest(ids) x
    on conflict (user_id) do update set
      dikirimi_at = case p_action when 'tandai' then now() when 'batal' then null else e.dikirimi_at end,
      tolak_at = case p_action when 'tolak' then now() when 'terima' then null else e.tolak_at end;
    get diagnostics n = row_count;
    insert into edu.audit (actor, action, user_id, detail)
    values (actor, 'email_' || p_action, case when n = 1 then ids[1] end, jsonb_build_object('jumlah', n));
    return jsonb_build_object('ok', true, 'jumlah', n);
  end if;
  raise exception 'Aksi tidak dikenal.' using errcode = '22023';
end;
$$;

revoke all on function edu.hari_wib(timestamptz) from public, anon, authenticated;
revoke all on function edu.keaktifan() from public, anon, authenticated;
revoke all on function public.server_edu_keaktifan(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.server_edu_keaktifan(text, text, jsonb) to service_role;
