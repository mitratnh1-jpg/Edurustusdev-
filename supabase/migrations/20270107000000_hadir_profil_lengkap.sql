alter table public.profiles add column if not exists nuptk text;
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists mapel_utama text;
alter table public.profiles add column if not exists jabatan text;
alter table public.profiles add column if not exists bio text;

do $$
declare
  r record;
  cname text;
begin
  for r in
    select * from (values ('nuptk', 40), ('phone', 40), ('mapel_utama', 120), ('jabatan', 120), ('bio', 2000)) as t(col, maxlen)
  loop
    cname := 'profiles_' || r.col || '_len';
    if not exists (select 1 from pg_constraint where conname = cname and conrelid = 'public.profiles'::regclass) then
      execute format('alter table public.profiles add constraint %I check (char_length(%I) <= %s)', cname, r.col, r.maxlen);
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';
