create table if not exists public.teaching_schedules (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  class_id    uuid references public.classes(id) on delete set null,
  hari        smallint not null check (hari between 1 and 7),
  jam_mulai   time not null,
  jam_selesai time not null,
  kelas       text not null default '' check (char_length(kelas) <= 60),
  mapel       text not null default '' check (char_length(mapel) <= 120),
  ruang       text not null default '' check (char_length(ruang) <= 60),
  catatan     text not null default '' check (char_length(catatan) <= 200),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint teaching_schedules_jam check (jam_selesai > jam_mulai)
);

create index if not exists teaching_schedules_user_hari on public.teaching_schedules (user_id, hari, jam_mulai);
create index if not exists teaching_schedules_class on public.teaching_schedules (class_id) where class_id is not null;

alter table public.teaching_schedules enable row level security;

drop policy if exists "teaching_schedules_own" on public.teaching_schedules;
create policy "teaching_schedules_own" on public.teaching_schedules
  for all to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (class_id is null or exists (
      select 1 from public.classes c
      where c.id = teaching_schedules.class_id
        and c.user_id = auth.uid()
    ))
  );

create or replace function public.hadir_schedule_guard() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtextextended('hadir_jadwal:' || new.user_id::text, 0));
    if (select count(*) from public.teaching_schedules where user_id = new.user_id) >= 100 then
      raise exception 'Jadwal mengajar maksimal 100 baris per guru.' using errcode = 'P0001';
    end if;
  else
    new.user_id := old.user_id;
    new.created_at := old.created_at;
  end if;
  new.kelas := btrim(new.kelas);
  new.mapel := btrim(new.mapel);
  new.ruang := btrim(new.ruang);
  new.catatan := btrim(new.catatan);
  new.updated_at := now();
  return new;
end $$;
revoke all on function public.hadir_schedule_guard() from public, anon, authenticated;

drop trigger if exists hadir_schedule_guard on public.teaching_schedules;
create trigger hadir_schedule_guard before insert or update on public.teaching_schedules
  for each row execute function public.hadir_schedule_guard();

grant select, insert, update, delete on table public.teaching_schedules to authenticated;
revoke all on table public.teaching_schedules from anon;
