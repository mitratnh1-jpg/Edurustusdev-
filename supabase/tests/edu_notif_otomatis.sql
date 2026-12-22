\set ON_ERROR_STOP 1
set role anon;
do $$ begin perform public.server_edu_notify('system@edu.rutusdev.com', 'sweep', '{}'); raise exception 'anon memanggil server_edu_notify'; exception when insufficient_privilege then null; end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', false);
do $$ begin perform public.server_edu_notify('system@edu.rutusdev.com', 'sweep', '{"url":"https://jahat.example/api/edu/notify","secret":"aaaaaaaaaaaaaaaaaaaaaaaa"}'); raise exception 'guru memasang webhook'; exception when insufficient_privilege then null; end $$;
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
do $$ declare r jsonb; begin
  r := public.server_edu_notify('system@edu.rutusdev.com', 'sweep', '{}');
  if (r -> 'hook' ->> 'cfg')::boolean then raise exception 'cfg tidak boleh ada sebelum dipasang: %', r; end if;
  if (r -> 'hook' ->> 'pg_net') is null then raise exception 'status pg_net harus dilaporkan'; end if;
  r := public.server_edu_notify('system@edu.rutusdev.com', 'sweep', '{"url":"http://edu.contoh.id/api/edu/notify","secret":"0123456789abcdef0123456789abcdef"}');
  if (r -> 'hook' ->> 'cfg')::boolean then raise exception 'url http tidak boleh dipasang'; end if;
  r := public.server_edu_notify('system@edu.rutusdev.com', 'sweep', '{"url":"https://edu.contoh.id/api/lain","secret":"0123456789abcdef0123456789abcdef"}');
  if (r -> 'hook' ->> 'cfg')::boolean then raise exception 'jalur selain /api/edu/notify tidak boleh dipasang'; end if;
  r := public.server_edu_notify('system@edu.rutusdev.com', 'sweep', '{"url":"https://edu.contoh.id/api/edu/notify","secret":"pendek"}');
  if (r -> 'hook' ->> 'cfg')::boolean then raise exception 'kunci pendek tidak boleh dipasang'; end if;
  r := public.server_edu_notify('system@edu.rutusdev.com', 'sweep', '{"url":"https://edu.contoh.id/api/edu/notify","secret":"0123456789abcdef0123456789abcdef"}');
  if not (r -> 'hook' ->> 'cfg')::boolean then raise exception 'webhook sah harus terpasang: %', r; end if;
  if (select v from edu.notify_cfg where k = 'url') <> 'https://edu.contoh.id/api/edu/notify' then raise exception 'url salah'; end if;
  r := public.server_edu_notify('system@edu.rutusdev.com', 'sweep', '{"url":"https://edu.contoh.id/api/edu/notify","secret":"fedcba9876543210fedcba9876543210"}');
  if (select v from edu.notify_cfg where k = 'secret') <> 'fedcba9876543210fedcba9876543210' then raise exception 'kunci baru harus menggantikan yang lama'; end if;
  r := public.server_edu_notify('system@edu.rutusdev.com', 'sweep', '{}');
  if not (r -> 'hook' ->> 'cfg')::boolean then raise exception 'sapuan tanpa argumen tidak boleh menghapus webhook'; end if;
end $$;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c1', 'baru@x.id');
do $$ declare r jsonb; begin
  if not exists (select 1 from edu.admin_events where kind = 'signup' and ref = '00000000-0000-0000-0000-0000000000c1') then raise exception 'pendaftar baru tidak tercatat walau pengiriman instan gagal'; end if;
  r := public.server_edu_notify('system@edu.rutusdev.com', 'sweep', '{}');
  if not exists (select 1 from jsonb_array_elements(r -> 'events') e where e ->> 'ref' = '00000000-0000-0000-0000-0000000000c1') then raise exception 'sapuan harus membawa pendaftar baru: %', r; end if;
end $$;
select 'NOTIF OTOMATIS: semua uji lulus' as hasil;
