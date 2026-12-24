\set ON_ERROR_STOP 1
create temp table hasil (uji text, ok boolean);
grant all on hasil to authenticated, service_role;
insert into auth.users (id, email) select ('00000000-0000-0000-0000-0000000002' || lpad(n::text, 2, '0'))::uuid, e
  from (values (1, 'ulang@x.id'), (2, 'lunas@x.id'), (3, 'waktu@x.id')) v(n, e);

create function pg_temp.pakai(p uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, false);
$$;
create function pg_temp.klaim(p_kunci text) returns uuid language plpgsql as $$
declare k uuid;
begin
  k := (public.edu_checkout('[{"plan":"guru","period":"quarter"}]', p_kunci) ->> 'order_id')::uuid;
  perform public.edu_order_submit(k, 'Guru Uji', current_date);
  return k;
end $$;
create function pg_temp.sementara() returns boolean language sql as $$
  select coalesce((public.edu_me() -> 'entitlement' ->> 'provisional')::boolean, false);
$$;
grant execute on function pg_temp.pakai(uuid), pg_temp.klaim(text), pg_temp.sementara() to authenticated;

set role authenticated;
select pg_temp.pakai('00000000-0000-0000-0000-000000000201');
insert into hasil select 'sebelum klaim: penanda mati', not coalesce((public.edu_me() ->> 'sementara_habis')::boolean, true);
select pg_temp.klaim('uji-sementara-0000001') as satu \gset
insert into hasil select 'klaim pertama: akses sementara menyala', pg_temp.sementara();
insert into hasil select 'klaim pertama: tidak ditandai berulang', (o ->> 'klaim_lama')::int = 0 from jsonb_array_elements(public.edu_me() -> 'orders') o;
reset role;
update edu.orders set submitted_at = now() - interval '15 days', created_at = now() - interval '15 days' where id = :'satu';
set role authenticated;
insert into hasil select 'klaim kedaluwarsa: akses mati', not pg_temp.sementara();
insert into hasil select 'klaim kedaluwarsa: penanda menyala', (public.edu_me() ->> 'sementara_habis')::boolean;
select pg_temp.klaim('uji-sementara-0000002') as dua \gset
insert into hasil select 'klaim kedua tanpa pembayaran: akses tetap mati', not pg_temp.sementara();
insert into hasil select 'klaim kedua: tetap memakai PRO Gratis atau menunggu', public.edu_me() -> 'entitlement' ->> 'status' in ('none', 'active') and coalesce(public.edu_me() -> 'entitlement' ->> 'plan', 'trial') = 'trial';
insert into hasil select 'klaim kedua: ditandai untuk admin', (o ->> 'klaim_lama')::int = 1 from jsonb_array_elements(public.edu_me() -> 'orders') o where (o ->> 'order_id')::uuid = :'dua';
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
insert into hasil select 'panel admin menerima tanda', (o ->> 'klaim_lama')::int = 1 from jsonb_array_elements(public.server_edu('admin@x.id', 'overview', '{}') -> 'orders') o where (o ->> 'order_id')::uuid = :'dua';
select public.server_edu('admin@x.id', 'payment_confirm', jsonb_build_object('order_id', :'dua', 'expected_total', (select total_amount from edu.orders where id = :'dua'), 'note', 'cocok'));
set role authenticated;
select pg_temp.pakai('00000000-0000-0000-0000-000000000201');
insert into hasil select 'pembayaran disetujui: paket penuh', e ->> 'status' = 'active' and e ->> 'plan' = 'guru' and not (e ->> 'provisional')::boolean from (select public.edu_me() -> 'entitlement' e) x;
insert into hasil select 'pembayaran disetujui: penanda mati lagi', not (public.edu_me() ->> 'sementara_habis')::boolean;
reset role;
update edu.subscriptions set starts_at = now() - interval '200 days', ends_at = now() - interval '60 days' where user_id = '00000000-0000-0000-0000-000000000201';
set role authenticated;
select pg_temp.klaim('uji-sementara-0000003');
insert into hasil select 'pelanggan yang pernah lunas: akses sementara menyala lagi', pg_temp.sementara();
reset role;

insert into edu.trial_reviews (user_id, status, actor) values ('00000000-0000-0000-0000-000000000202', 'approved', 'admin@x.id'), ('00000000-0000-0000-0000-000000000203', 'approved', 'admin@x.id') on conflict (user_id) do update set status = 'approved';
create function pg_temp.isi_lama(p uuid, t text) returns int language plpgsql as $$
declare k uuid; n int := 0; d timestamptz := '2020-01-01';
begin
  select id into k from public.classes where user_id = p;
  if k is null then insert into public.classes (user_id, nama_kelas) values (p, 'A') returning id into k; end if;
  for i in 1..40 loop
    if t = 'sesi' then insert into public.attendance_sessions (user_id, class_id, tanggal, pertemuan_ke, created_at) values (p, k, current_date, i, d);
    elsif t = 'jurnal' then insert into public.journals (user_id, class_id, tanggal, materi_kegiatan, created_at) values (p, k, current_date, 'x', d);
    else insert into public.finances (user_id, class_id, tanggal, tipe, kategori, nominal, created_at) values (p, k, current_date, 'Pemasukan', 'Kas Kelas', 1000, d); end if;
    n := i;
  end loop;
  return n;
exception when sqlstate 'P0001' then return n;
end $$;
create function pg_temp.isi_ubah(p uuid) returns int language plpgsql as $$
declare k uuid; n int := 0;
begin
  select id into k from public.classes where user_id = p;
  for i in 1..40 loop
    begin
      insert into public.journals (user_id, class_id, tanggal, materi_kegiatan) values (p, k, current_date, 'x');
      n := i;
    exception when sqlstate 'P0001' then return n; end;
    update public.journals set created_at = '2020-01-01' where user_id = p;
  end loop;
  return n;
end $$;
grant execute on function pg_temp.isi_lama(uuid, text), pg_temp.isi_ubah(uuid) to authenticated;
set role authenticated;
select pg_temp.pakai('00000000-0000-0000-0000-000000000203');
do $$ declare r text; m int; p uuid := '00000000-0000-0000-0000-000000000203'; begin
  foreach r in array array['sesi', 'jurnal', 'kas'] loop
    m := pg_temp.isi_lama(p, r);
    insert into hasil select 'batas ' || r || ' memakai waktu server', (select count(*) from public.journals where user_id = p and r = 'jurnal') + (select count(*) from public.attendance_sessions where user_id = p and r = 'sesi') + (select count(*) from public.finances where user_id = p and r = 'kas') <= case r when 'sesi' then 20 when 'jurnal' then 10 else 30 end and m < 40;
  end loop;
end $$;
insert into public.classes (user_id, nama_kelas) select '00000000-0000-0000-0000-000000000203', 'A' where not exists (select 1 from public.classes where user_id = '00000000-0000-0000-0000-000000000203');
insert into hasil select 'mengubah tanggal data lama tidak menambah jatah', pg_temp.isi_ubah('00000000-0000-0000-0000-000000000203') = 10;
insert into hasil select 'waktu dibuat tidak bisa diubah guru', not exists (select 1 from public.journals where created_at < now() - interval '1 day');
update public.journals set materi_kegiatan = 'diubah' where user_id = '00000000-0000-0000-0000-000000000203';
insert into hasil select 'isi jurnal tetap bisa diubah', bool_and(materi_kegiatan = 'diubah') and count(*) = 10 from public.journals;
reset role;
select set_config('request.jwt.claims', '', false);
insert into public.journals (user_id, class_id, tanggal, materi_kegiatan, created_at) select '00000000-0000-0000-0000-000000000202', null, '2026-01-05', 'pulih', '2026-01-05';
insert into hasil select 'pemulihan cadangan menjaga tanggal asli', created_at::date = '2026-01-05' from public.journals where materi_kegiatan = 'pulih';
select uji, case when ok then 'OK' else 'ADA MASALAH' end as hasil from hasil;
