\set ON_ERROR_STOP 1
update edu.meta set v = 0 where k = 'trial_on';
create or replace function edu.order_json(o edu.orders) returns jsonb language sql stable set search_path = '' as $$ select jsonb_build_object('order_id', o.id, 'reference', o.reference, 'status', o.status) $$;
create or replace function public.edu_order_create(p_plan text, p_period text, p_school_id uuid, p_school_name text, p_idempotency_key text) returns jsonb language sql as $$ select '{}'::jsonb $$;
grant execute on function public.edu_order_create(text, text, uuid, text, text) to authenticated;
grant truncate, references, trigger on all tables in schema public to authenticated, anon;
\ir ../migrations/20270105000000_edu_perbaikan_tagihan.sql
\ir ../migrations/20270105000000_edu_perbaikan_tagihan.sql
\ir ../migrations/20270106000000_edu_blokir_diskon_tahun.sql
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000f1', 'f1@x.id') on conflict do nothing;
do $$ begin if to_regprocedure('public.edu_order_create(text, text, uuid, text, text)') is not null then raise exception 'fungsi pembelian lama masih ada'; end if; end $$;
do $$ declare r record; begin
  for r in select c.relname, x.p from pg_class c join pg_namespace n on n.oid = c.relnamespace cross join (values ('truncate'), ('references'), ('trigger')) x(p) where n.nspname = 'public' and c.relkind = 'r' loop
    if has_table_privilege('authenticated', 'public.' || r.relname, r.p) or has_table_privilege('anon', 'public.' || r.relname, r.p) then raise exception 'hak % masih ada di %', r.p, r.relname; end if;
  end loop;
  if not has_table_privilege('authenticated', 'public.students', 'insert') or not has_table_privilege('authenticated', 'public.grades', 'update') then raise exception 'hak kerja guru ikut tercabut'; end if;
end $$;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}', false);
do $$ declare c jsonb; m jsonb; begin
  c := public.edu_checkout('[{"plan":"guru","period":"year"}]', 'uji-tagihan-0000000001');
  if jsonb_typeof(c -> 'items') is distinct from 'array' or jsonb_array_length(c -> 'items') <> 1 then raise exception 'tagihan tanpa daftar isi: %', c; end if;
  m := public.edu_me();
  if jsonb_array_length(m -> 'orders' -> 0 -> 'items') <> 1 or (m -> 'orders' -> 0 -> 'items' -> 0 ->> 'amount')::int <> 319000 then raise exception 'isi tagihan di halaman akun salah: %', m -> 'orders'; end if;
  if not exists (select 1 from jsonb_array_elements(m -> 'plans') p where p ->> 'code' = 'guru' and (p ->> 'students_cap')::int = 200) then raise exception 'batas murid PRO Guru tidak dikirim ke halaman harga'; end if;
  if not exists (select 1 from jsonb_array_elements(m -> 'plans') p where p ->> 'code' = 'hadir' and p -> 'students_cap' = 'null'::jsonb) then raise exception 'Lisensi Hadir seharusnya tanpa batas murid'; end if;
end $$;
reset role;
insert into edu.subscriptions (user_id, plan_code, starts_at, ends_at, grant_key) values ('00000000-0000-0000-0000-0000000000f1', 'guru', now() - interval '1 day', now() + interval '30 days', 'uji-langganan-000001');
insert into public.classes (id, user_id, nama_kelas, mapel) values ('f0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000f1', 'VII A', 'IPA');
insert into public.students (user_id, class_id, nama) select '00000000-0000-0000-0000-0000000000f1', 'f0000000-0000-0000-0000-000000000001', 'Murid ' || g from generate_series(1, 200) g;
do $$ begin
  insert into public.students (user_id, class_id, nama) values ('00000000-0000-0000-0000-0000000000f1', 'f0000000-0000-0000-0000-000000000001', 'Murid 201');
  raise exception 'murid ke-201 diterima';
exception when sqlstate 'P0001' then
  if sqlerrm not like '%Lisensi Hadir%' or sqlerrm not like '%200%' then raise; end if;
end $$;
insert into edu.subscriptions (user_id, plan_code, starts_at, ends_at, grant_key) values ('00000000-0000-0000-0000-0000000000f1', 'hadir', now() - interval '1 day', now() + interval '30 days', 'uji-langganan-000002');
insert into public.students (user_id, class_id, nama) values ('00000000-0000-0000-0000-0000000000f1', 'f0000000-0000-0000-0000-000000000001', 'Murid 201');
select 'PERBAIKAN TAGIHAN: semua uji lulus' as hasil;
