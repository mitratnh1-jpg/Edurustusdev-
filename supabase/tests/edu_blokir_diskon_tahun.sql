\set ON_ERROR_STOP 1
create temp table hasil (uji text, ok boolean);
grant all on hasil to authenticated, service_role;
insert into auth.users (id, email) select ('00000000-0000-0000-0000-0000000001' || lpad(n::text, 2, '0'))::uuid, e
  from (values (1, 'baru@x.id'), (2, 'ditolak@x.id'), (3, 'berakhir@x.id'), (4, 'Curang.Sekali@gmail.com'), (5, 'bayar@x.id'), (6, 'belitolak@x.id'), (7, 'lisensikuis@x.id'), (8, 'tenggang@x.id')) v(n, e);
insert into edu.trial_reviews (user_id, status, actor) values ('00000000-0000-0000-0000-000000000102', 'rejected', 'admin@x.id');
insert into edu.subscriptions (user_id, plan_code, starts_at, ends_at, grant_key) values
  ('00000000-0000-0000-0000-000000000103', 'guru', now() - interval '300 days', now() - interval '200 days', 'uji-berakhir-0000001'),
  ('00000000-0000-0000-0000-000000000107', 'quiz', now() - interval '3 days', now() + interval '20 days', 'uji-lisensi-00000001'),
  ('00000000-0000-0000-0000-000000000108', 'guru', now() - interval '90 days', now() - interval '3 days', 'uji-tenggang-0000001');

create function pg_temp.isi(p uuid) returns text language plpgsql as $$
declare k uuid; n int; r text := ''; t text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  begin
    insert into public.classes (user_id, nama_kelas) values (p, 'A') returning id into k; r := '1';
    begin insert into public.classes (user_id, nama_kelas) values (p, 'B'); r := '2'; insert into public.classes (user_id, nama_kelas) values (p, 'C'); r := '3'; exception when sqlstate 'P0001' then null; end;
  exception when sqlstate 'P0001' then return 'tolak'; end;
  foreach t in array array['murid', 'sesi', 'jurnal', 'kas'] loop
    n := 0;
    begin
      for i in 1..60 loop
        if t = 'murid' then insert into public.students (user_id, class_id, nama) values (p, k, 'M' || i);
        elsif t = 'sesi' then insert into public.attendance_sessions (user_id, class_id, tanggal, pertemuan_ke) values (p, k, current_date, i);
        elsif t = 'jurnal' then insert into public.journals (user_id, class_id, tanggal, materi_kegiatan) values (p, k, current_date, 'x');
        else insert into public.finances (user_id, class_id, tanggal, tipe, kategori, nominal) values (p, k, current_date, 'Pemasukan', 'Kas Kelas', 1000); end if;
        n := i;
      end loop;
    exception when sqlstate 'P0001' then null; end;
    r := r || '/' || n;
  end loop;
  return r;
end $$;
grant execute on function pg_temp.isi(uuid) to authenticated;
set role authenticated;
insert into hasil select 'menunggu: belum bisa menambah data', pg_temp.isi('00000000-0000-0000-0000-000000000101') = 'tolak';
insert into hasil select 'ditolak: batas sama dengan PRO Gratis', pg_temp.isi('00000000-0000-0000-0000-000000000102') = '1/30/20/10/30';
insert into hasil select 'paket berakhir: batas sama dengan PRO Gratis', pg_temp.isi('00000000-0000-0000-0000-000000000103') = '1/30/20/10/30';

insert into hasil select 'lisensi tanpa Hadir: tetap 2 kelas seperti sebelumnya', pg_temp.isi('00000000-0000-0000-0000-000000000107') = '2/60/60/60/60';
insert into hasil select 'masa tenggang: tetap 2 kelas seperti sebelumnya', pg_temp.isi('00000000-0000-0000-0000-000000000108') = '2/60/60/60/60';

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000106","role":"authenticated"}', false);
insert into hasil select 'pembelian ditolak: sebelumnya menunggu', public.edu_me() -> 'entitlement' ? 'trial_pending';
select public.edu_checkout('[{"plan":"guru","period":"year"}]', 'uji-tolak-00000000001') ->> 'order_id' as tolak \gset
insert into hasil select 'diskon dipesan oleh tagihan pertama', (public.edu_me() ->> 'year_discount_months')::int = 0;
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
select public.server_edu('admin@x.id', 'payment_reject', jsonb_build_object('order_id', :'tolak', 'note', 'mutasi tidak ada'));
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000106","role":"authenticated"}', false);
insert into hasil select 'pembelian ditolak: mendapat PRO Gratis saja', e ->> 'plan' = 'trial' and (e ->> 'trial')::boolean from (select public.edu_me() -> 'entitlement' e) x;
insert into hasil select 'diskon kembali setelah tagihan ditolak', (public.edu_me() ->> 'year_discount_months')::int = 1;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000105","role":"authenticated"}', false);
insert into hasil select 'tahun pertama: 11 x bulanan', (public.edu_checkout('[{"plan":"guru","period":"year"}]', 'uji-tahun-00000000001') ->> 'base_amount')::int = 319000;
insert into hasil select 'tahun berikutnya: 12 x bulanan', (public.edu_checkout('[{"plan":"guru","period":"year"}]', 'uji-tahun-00000000002') ->> 'base_amount')::int = 348000;
insert into hasil select 'harga katalog mengikuti bulanan', (p ->> 'year_price')::int = 348000 and (p ->> 'year_first_price')::int = 319000 from jsonb_array_elements(public.edu_me() -> 'plans') p where p ->> 'code' = 'guru';
do $$ begin perform public.server_edu_aturan('admin@x.id', 'blokir_daftar', '{}'); insert into hasil values ('guru tidak bisa memakai fungsi admin', false);
exception when insufficient_privilege then insert into hasil values ('guru tidak bisa memakai fungsi admin', true); end $$;
do $$ begin perform 1 from edu.email_blokir; insert into hasil values ('guru tidak bisa membaca daftar blokir', false);
exception when insufficient_privilege then insert into hasil values ('guru tidak bisa membaca daftar blokir', true); end $$;
reset role;

select set_config('request.jwt.claims', '{"role":"service_role"}', false);
select public.server_edu('admin@x.id', 'plan_update', '{"code":"guru","expected_price":29000,"monthly_price":45000,"reason":"uji harga"}');
select public.server_edu_aturan('admin@x.id', 'diskon_tahun', '{"bulan":2,"sekali":1,"reason":"uji diskon"}');
insert into hasil select 'harga bulanan berubah, harga 12 bulan ikut', (p ->> 'year_price')::int = 540000 and (p ->> 'year_first_price')::int = 450000 from jsonb_array_elements(edu.plans_json()) p where p ->> 'code' = 'guru';
do $$ begin perform public.server_edu_aturan('admin@x.id', 'diskon_tahun', '{"bulan":9,"sekali":1,"reason":"uji diskon"}'); insert into hasil values ('diskon berlebihan ditolak', false);
exception when sqlstate '22023' then insert into hasil values ('diskon berlebihan ditolak', true); end $$;

do $$ begin perform public.server_edu_aturan('admin@x.id', 'blokir', '{"user_id":"00000000-0000-0000-0000-000000000104"}'); insert into hasil values ('blokir tanpa alasan ditolak', false);
exception when sqlstate '22023' then insert into hasil values ('blokir tanpa alasan ditolak', true); end $$;
select public.server_edu_aturan('admin@x.id', 'blokir', '{"user_id":"00000000-0000-0000-0000-000000000104","reason":"akun ganda"}');
select public.server_edu_aturan('admin@x.id', 'blokir', '{"user_id":"00000000-0000-0000-0000-000000000104","reason":"akun ganda"}');
insert into hasil select 'terblokir: tanpa hak akses', e ->> 'status' = 'none' and (e ->> 'blocked')::boolean from (select edu.entitlement('00000000-0000-0000-0000-000000000104') e) x;
insert into hasil select 'email utuh tidak disimpan di daftar blokir', petunjuk = 'cu***@gmail.com' from edu.email_blokir;
set role authenticated;
insert into hasil select 'terblokir: tidak bisa menambah data', pg_temp.isi('00000000-0000-0000-0000-000000000104') = 'tolak';
reset role;
create function pg_temp.daftar(e text) returns boolean language plpgsql as $$ begin insert into auth.users (email) values (e); return true; exception when insufficient_privilege then return false; end $$;
delete from auth.users where id = '00000000-0000-0000-0000-000000000104';
insert into hasil select 'email sama tidak bisa mendaftar ulang', not pg_temp.daftar('curang.sekali@gmail.com') and not pg_temp.daftar('curangsekali+2@googlemail.com');
insert into hasil select 'email lain tetap bisa mendaftar', pg_temp.daftar('curang.lain@gmail.com') and pg_temp.daftar('curangsekali@x.id');
do $$ begin update auth.users set email = 'curangsekali@gmail.com' where email = 'baru@x.id'; insert into hasil values ('ganti email ke yang diblokir ditolak', false);
exception when insufficient_privilege then insert into hasil values ('ganti email ke yang diblokir ditolak', true); end $$;
update auth.users set email = email, last_sign_in_at = now() where email = 'baru@x.id';
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
select public.server_edu_aturan('admin@x.id', 'buka_blokir', jsonb_build_object('sidik', (select sidik from edu.email_blokir), 'reason', 'sudah diperiksa'));
insert into hasil select 'blokir dibuka: bisa mendaftar lagi', pg_temp.daftar('curang.sekali@gmail.com');
select public.server_edu_aturan('admin@x.id', 'blokir', jsonb_build_object('user_id', id, 'reason', 'akun ganda')) from auth.users where email = 'curang.lain@gmail.com';
select public.server_edu('admin@x.id', 'unsuspend', jsonb_build_object('user_id', id, 'reason', 'keliru')) from auth.users where email = 'curang.lain@gmail.com';
insert into hasil select 'buka tangguhan ikut membuka blokir', not exists (select 1 from edu.email_blokir) and not exists (select 1 from edu.accounts where blocked_at is not null);

select case when bool_and(coalesce(ok, false)) then 'BLOKIR DAN HARGA TAHUNAN: semua lulus' else 'ADA MASALAH: ' || string_agg(uji, '; ') filter (where not coalesce(ok, false)) end as hasil, count(*) from hasil;
