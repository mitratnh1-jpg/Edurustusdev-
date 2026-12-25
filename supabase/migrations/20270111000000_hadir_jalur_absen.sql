alter table public.classes add column if not exists jalur text[];
alter table public.classes add column if not exists bk_murid jsonb;
alter table public.attendance_sessions add column if not exists jalur text not null default 'mapel';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'classes_jalur_sah' and conrelid = 'public.classes'::regclass) then
    alter table public.classes add constraint classes_jalur_sah
      check (jalur is null or (cardinality(jalur) between 1 and 3 and array_position(jalur, null) is null and jalur <@ array['mapel', 'harian', 'bk']));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'classes_bk_murid_sah' and conrelid = 'public.classes'::regclass) then
    alter table public.classes add constraint classes_bk_murid_sah
      check (bk_murid is null or (jsonb_typeof(bk_murid) = 'object' and pg_column_size(bk_murid) <= 32768));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'attendance_sessions_jalur_sah' and conrelid = 'public.attendance_sessions'::regclass) then
    alter table public.attendance_sessions add constraint attendance_sessions_jalur_sah
      check (jalur in ('mapel', 'harian', 'bk'));
  end if;
end $$;

create unique index if not exists attendance_sessions_satu_per_hari
  on public.attendance_sessions (class_id, jalur, tanggal) where jalur <> 'mapel';

notify pgrst, 'reload schema';
