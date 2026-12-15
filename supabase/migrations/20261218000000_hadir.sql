create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  nip           text,
  nama_lengkap  text,
  email         text,
  nama_sekolah  text,
  avatar_url    text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.classes (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  nama_kelas     text not null,
  tingkat        text,
  jurusan        text,
  tahun_ajaran   text default '2026/2027',
  semester       text default 'Ganjil' check (semester in ('Ganjil', 'Genap')),
  mapel          text,
  kkm            numeric default 75 check (kkm between 0 and 100),
  formatif_count int default 5 check (formatif_count between 1 and 15),
  tp_titles      jsonb default '{}'::jsonb,
  created_at     timestamptz not null default now()
);

create table if not exists public.students (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  class_id     uuid not null references public.classes(id) on delete cascade,
  nisn         text,
  no_urut      int default 1 check (no_urut > 0),
  nama         text not null,
  gender       text default 'L' check (gender in ('L', 'P')),
  kontak_ortu  text default '',
  catatan      text default '',
  created_at   timestamptz not null default now()
);

create table if not exists public.attendance_sessions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  class_id          uuid not null references public.classes(id) on delete cascade,
  pertemuan_ke      int not null default 1 check (pertemuan_ke > 0),
  tanggal           date not null,
  mapel             text,
  jam_pelajaran     text,
  materi            text default '',
  kegiatan          text default '',
  catatan_kegiatan  text default '',
  created_at        timestamptz not null default now()
);

create table if not exists public.attendance_records (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.attendance_sessions(id) on delete cascade,
  student_id  uuid not null references public.students(id) on delete cascade,
  status      text not null default 'H' check (status in ('H', 'S', 'I', 'A', 'D')),
  keterangan  text default '',
  updated_at  timestamptz not null default now(),
  constraint attendance_records_session_student_key unique (session_id, student_id)
);

create table if not exists public.grades (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users(id) on delete cascade,
  class_id           uuid not null references public.classes(id) on delete cascade,
  student_id         uuid not null references public.students(id) on delete cascade,
  formatif           jsonb default '[]'::jsonb,
  sts                numeric,
  sas                numeric,
  deskripsi_merdeka  text default '',
  updated_at         timestamptz not null default now(),
  constraint grades_class_student_key unique (class_id, student_id)
);

create table if not exists public.journals (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  class_id         uuid references public.classes(id) on delete set null,
  tanggal          date not null,
  pendidik         text,
  mapel            text,
  pertemuan_ke     int default 1,
  jam_pelajaran    text,
  materi_kegiatan  text,
  absensi_catatan  text default '',
  semester         text default 'Ganjil',
  created_at       timestamptz not null default now()
);

create table if not exists public.finances (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  class_id    uuid not null references public.classes(id) on delete cascade,
  student_id  uuid references public.students(id) on delete set null,
  tanggal     date not null,
  tipe        text not null check (tipe in ('Pemasukan', 'Pengeluaran')),
  kategori    text not null check (kategori in ('Kas Kelas', 'Tabungan Siswa')),
  keterangan  text,
  nominal     numeric not null default 0 check (nominal >= 0),
  pencatat    text,
  created_at  timestamptz not null default now()
);

create index if not exists idx_classes_user            on public.classes(user_id);
create index if not exists idx_students_user           on public.students(user_id);
create index if not exists idx_students_class          on public.students(class_id);
create index if not exists idx_att_sessions_user       on public.attendance_sessions(user_id);
create index if not exists idx_att_sessions_class      on public.attendance_sessions(class_id);
create index if not exists idx_att_records_session     on public.attendance_records(session_id);
create index if not exists idx_att_records_student     on public.attendance_records(student_id);
create index if not exists idx_grades_user             on public.grades(user_id);
create index if not exists idx_journals_user           on public.journals(user_id);
create index if not exists idx_journals_class          on public.journals(class_id);
create index if not exists idx_finances_user           on public.finances(user_id);
create index if not exists idx_finances_class          on public.finances(class_id);
create index if not exists idx_finances_student        on public.finances(student_id);

alter table public.profiles            enable row level security;
alter table public.classes             enable row level security;
alter table public.students            enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.attendance_records  enable row level security;
alter table public.grades              enable row level security;
alter table public.journals            enable row level security;
alter table public.finances            enable row level security;

drop policy if exists "profiles_own" on public.profiles;
create policy "profiles_own" on public.profiles
  for all to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "classes_own" on public.classes;
create policy "classes_own" on public.classes
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "students_own" on public.students;
create policy "students_own" on public.students
  for all to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.classes c
      where c.id = students.class_id
        and c.user_id = auth.uid()
    )
  );

drop policy if exists "attendance_sessions_own" on public.attendance_sessions;
create policy "attendance_sessions_own" on public.attendance_sessions
  for all to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.classes c
      where c.id = attendance_sessions.class_id
        and c.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.classes c
      where c.id = attendance_sessions.class_id
        and c.user_id = auth.uid()
    )
  );

drop policy if exists "grades_own" on public.grades;
create policy "grades_own" on public.grades
  for all to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.classes c
      where c.id = grades.class_id
        and c.user_id = auth.uid()
    )
    and exists (
      select 1 from public.students s
      where s.id = grades.student_id
        and s.class_id = grades.class_id
        and s.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.classes c
      where c.id = grades.class_id
        and c.user_id = auth.uid()
    )
    and exists (
      select 1 from public.students s
      where s.id = grades.student_id
        and s.class_id = grades.class_id
        and s.user_id = auth.uid()
    )
  );

drop policy if exists "journals_own" on public.journals;
create policy "journals_own" on public.journals
  for all to authenticated
  using (
    auth.uid() = user_id
    and (class_id is null or exists (
      select 1 from public.classes c
      where c.id = journals.class_id
        and c.user_id = auth.uid()
    ))
  )
  with check (
    auth.uid() = user_id
    and (class_id is null or exists (
      select 1 from public.classes c
      where c.id = journals.class_id
        and c.user_id = auth.uid()
    ))
  );

drop policy if exists "finances_own" on public.finances;
create policy "finances_own" on public.finances
  for all to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.classes c
      where c.id = finances.class_id
        and c.user_id = auth.uid()
    )
    and (student_id is null or exists (
      select 1 from public.students s
      where s.id = finances.student_id
        and s.class_id = finances.class_id
        and s.user_id = auth.uid()
    ))
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.classes c
      where c.id = finances.class_id
        and c.user_id = auth.uid()
    )
    and (student_id is null or exists (
      select 1 from public.students s
      where s.id = finances.student_id
        and s.class_id = finances.class_id
        and s.user_id = auth.uid()
    ))
  );

drop policy if exists "attendance_records_own" on public.attendance_records;
create policy "attendance_records_own" on public.attendance_records
  for all to authenticated
  using (
    exists (
      select 1 from public.attendance_sessions s
      where s.id = attendance_records.session_id
        and s.user_id = auth.uid()
        and exists (
          select 1 from public.students st
          where st.id = attendance_records.student_id
            and st.class_id = s.class_id
            and st.user_id = auth.uid()
        )
    )
  )
  with check (
    exists (
      select 1 from public.attendance_sessions s
      where s.id = attendance_records.session_id
        and s.user_id = auth.uid()
        and exists (
          select 1 from public.students st
          where st.id = attendance_records.student_id
            and st.class_id = s.class_id
            and st.user_id = auth.uid()
        )
    )
  );

create table if not exists public.public_shares (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  class_id    uuid not null references public.classes(id) on delete cascade,
  student_id  uuid not null references public.students(id) on delete cascade,
  token_hash  text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  scopes      text[] not null default array['absen']::text[]
              check (cardinality(scopes) between 1 and 3 and scopes <@ array['absen','nilai','tabungan']::text[]),
  expires_at  timestamptz not null,
  revoked_at  timestamptz,
  created_at  timestamptz not null default now(),
  constraint public_shares_expiry_check check (expires_at > created_at and expires_at <= created_at + interval '366 days')
);

create index if not exists idx_public_shares_student_active on public.public_shares (student_id, created_at desc) where revoked_at is null;
create index if not exists idx_public_shares_user_created on public.public_shares (user_id, created_at desc);

alter table public.public_shares enable row level security;

drop policy if exists "public_shares_owner_read" on public.public_shares;
create policy "public_shares_owner_read" on public.public_shares
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "public_shares_owner_revoke" on public.public_shares;
create policy "public_shares_owner_revoke" on public.public_shares
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and revoked_at is not null);

revoke all on public.public_shares from anon, authenticated;
grant select (id, class_id, student_id, scopes, expires_at, revoked_at, created_at) on public.public_shares to authenticated;
grant update (revoked_at) on public.public_shares to authenticated;

create or replace function public.hadir_share_create(p_class_id uuid, p_student_id uuid, p_scopes text[], p_days integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  raw text;
  row_ public.public_shares;
  scopes_ text[];
begin
  if uid is null then
    raise exception 'Masuk terlebih dahulu.' using errcode = '42501';
  end if;
  if coalesce(p_days, 0) not between 1 and 365 then
    raise exception 'Masa berlaku tautan 1 sampai 365 hari.' using errcode = 'P0001';
  end if;
  select coalesce(array_agg(distinct s), array[]::text[]) into scopes_ from unnest(coalesce(p_scopes, array[]::text[])) s;
  if cardinality(scopes_) = 0 or not scopes_ <@ array['absen','nilai','tabungan']::text[] then
    raise exception 'Pilih isi tautan yang valid.' using errcode = 'P0001';
  end if;
  if not exists (
    select 1 from public.students st join public.classes c on c.id = st.class_id
    where st.id = p_student_id and c.id = p_class_id and st.user_id = uid and c.user_id = uid
  ) then
    raise exception 'Murid atau kelas tidak ditemukan.' using errcode = '42501';
  end if;
  if (select count(*) from public.public_shares where user_id = uid and created_at > now() - interval '1 hour') >= 120 then
    raise exception 'Terlalu banyak tautan dibuat. Coba lagi nanti.' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('hadir_share:' || p_student_id::text, 0));
  raw := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.public_shares (user_id, class_id, student_id, token_hash, scopes, expires_at)
  values (uid, p_class_id, p_student_id, encode(extensions.digest(convert_to(raw, 'UTF8'), 'sha256'), 'hex'), scopes_, now() + make_interval(days => p_days))
  returning * into row_;
  update public.public_shares set revoked_at = now()
   where student_id = p_student_id and user_id = uid and revoked_at is null and id <> row_.id;
  return jsonb_build_object('id', row_.id, 'token', raw, 'class_id', row_.class_id, 'student_id', row_.student_id,
    'scopes', to_jsonb(row_.scopes), 'expires_at', row_.expires_at, 'created_at', row_.created_at);
end;
$$;

revoke all on function public.hadir_share_create(uuid, uuid, text[], integer) from public, anon;
grant execute on function public.hadir_share_create(uuid, uuid, text[], integer) to authenticated;

create or replace function public.get_public_share(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  share_row record;
  result jsonb;
  attendance_data jsonb;
  grades_data jsonb;
  savings_data jsonb;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    return null;
  end if;

  select ps.*, c.nama_kelas, c.mapel as class_mapel, c.tahun_ajaran,
         c.semester, c.kkm, s.nama as student_name, s.no_urut,
         p.nama_sekolah, p.nama_lengkap
    into share_row
    from public.public_shares ps
    join public.classes c on c.id = ps.class_id
    join public.students s on s.id = ps.student_id and s.class_id = ps.class_id
    left join public.profiles p on p.id = ps.user_id
   where ps.token_hash = encode(extensions.digest(convert_to(lower(p_token), 'UTF8'), 'sha256'), 'hex')
     and ps.revoked_at is null
     and ps.expires_at > now()
   limit 1;

  if not found then
    return null;
  end if;

  if 'absen' = any(share_row.scopes) then
    select jsonb_build_object(
      'total', count(*)::int,
      'summary', jsonb_build_object(
        'H', count(*) filter (where ar.status = 'H')::int,
        'S', count(*) filter (where ar.status = 'S')::int,
        'I', count(*) filter (where ar.status = 'I')::int,
        'A', count(*) filter (where ar.status = 'A')::int,
        'D', count(*) filter (where ar.status = 'D')::int
      ),
      'recent', coalesce((
        select jsonb_agg(jsonb_build_object(
          'tanggal', x.tanggal,
          'pertemuan_ke', x.pertemuan_ke,
          'status', x.status,
          'keterangan', x.keterangan
        ) order by x.tanggal desc, x.pertemuan_ke desc)
        from (
          select ats.tanggal, ats.pertemuan_ke, ar2.status, ar2.keterangan
          from public.attendance_records ar2
          join public.attendance_sessions ats on ats.id = ar2.session_id
          where ar2.student_id = share_row.student_id
            and ats.class_id = share_row.class_id
          order by ats.tanggal desc, ats.pertemuan_ke desc
          limit 100
        ) x
      ), '[]'::jsonb)
    ) into attendance_data
    from public.attendance_records ar
    join public.attendance_sessions ats on ats.id = ar.session_id
   where ar.student_id = share_row.student_id
     and ats.class_id = share_row.class_id;
  end if;

  if 'nilai' = any(share_row.scopes) then
    select to_jsonb(g) - 'id' - 'user_id' - 'class_id' - 'student_id' - 'updated_at'
      into grades_data
      from public.grades g
     where g.class_id = share_row.class_id
       and g.student_id = share_row.student_id
     limit 1;
    if grades_data is not null then
      grades_data := jsonb_build_object(
        'formatif', coalesce(grades_data->'formatif', '[]'::jsonb),
        'sts', grades_data->'sts',
        'sas', grades_data->'sas',
        'deskripsi', grades_data->'deskripsi_merdeka'
      );
    end if;
  end if;

  if 'tabungan' = any(share_row.scopes) then
    select jsonb_build_object(
      'saldo', coalesce(sum(case when f.tipe = 'Pemasukan' then f.nominal else -f.nominal end), 0),
      'recent', coalesce(jsonb_agg(jsonb_build_object(
        'tanggal', f.tanggal,
        'tipe', f.tipe,
        'keterangan', coalesce(f.keterangan, ''),
        'nominal', f.nominal
      ) order by f.tanggal desc), '[]'::jsonb)
    ) into savings_data
    from (
      select f.*
      from public.finances f
      where f.class_id = share_row.class_id
        and f.student_id = share_row.student_id
        and f.kategori = 'Tabungan Siswa'
      order by f.tanggal desc
      limit 100
    ) f;
  end if;

  result := jsonb_build_object(
    'school', coalesce(share_row.nama_sekolah, ''),
    'teacher', coalesce(share_row.nama_lengkap, ''),
    'class', jsonb_build_object(
      'nama', share_row.nama_kelas,
      'mapel', coalesce(share_row.class_mapel, ''),
      'tahun_ajaran', coalesce(share_row.tahun_ajaran, ''),
      'semester', coalesce(share_row.semester, ''),
      'kkm', coalesce(share_row.kkm, 75)
    ),
    'student', jsonb_build_object(
      'nama', share_row.student_name,
      'no_urut', share_row.no_urut
    ),
    'scopes', to_jsonb(share_row.scopes),
    'expires_at', share_row.expires_at,
    'attendance', attendance_data,
    'grades', grades_data,
    'savings', savings_data
  );

  return result;
end;
$$;

revoke all on function public.get_public_share(text) from public;
grant execute on function public.get_public_share(text) to anon, authenticated;

revoke all on public.profiles from anon;
revoke all on public.classes from anon;
revoke all on public.students from anon;
revoke all on public.attendance_sessions from anon;
revoke all on public.attendance_records from anon;
revoke all on public.grades from anon;
revoke all on public.journals from anon;
revoke all on public.finances from anon;
