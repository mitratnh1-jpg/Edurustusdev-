\set ON_ERROR_STOP 1
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e1', 'guruA@x.id'),
  ('00000000-0000-0000-0000-0000000000e2', 'guruB@x.id'),
  ('00000000-0000-0000-0000-0000000000e3', 'guruC@x.id');
create temp table hasil (uji text, ok boolean);
grant all on hasil to authenticated, service_role;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', false);
insert into hasil select 'awal tanpa paket', public.edu_me() -> 'entitlement' ->> 'status' = 'none';
insert into hasil select 'harga semester studio 234000', (select (p ->> 'semester_price')::int = 234000 from jsonb_array_elements(public.edu_me() -> 'plans') p where p ->> 'code' = 'studio');
select public.edu_order_create('complete', 'year', null, null, 'edu-key-00000000001') as o1 \gset
select :'o1'::jsonb ->> 'order_id' as oid, (:'o1'::jsonb ->> 'total_amount')::int as tot \gset
insert into hasil select 'kode unik 500-999', (:'o1'::jsonb ->> 'unique_code')::int between 500 and 999 and :tot = 690000 + (:'o1'::jsonb ->> 'unique_code')::int;
insert into hasil select 'idempoten', (x ->> 'order_id') = :'oid' and x ->> 'replayed' = 'true' from public.edu_order_create('studio', 'semester', null, null, 'edu-key-00000000001') x;
insert into hasil select 'kirim konfirmasi', public.edu_order_submit(:'oid', 'Guru A', (now() at time zone 'Asia/Jakarta')::date) ->> 'status' = 'submitted';
insert into hasil select 'kirim ulang idempoten', public.edu_order_submit(:'oid', 'Guru A', (now() at time zone 'Asia/Jakarta')::date) ->> 'replayed' = 'true';
insert into public.classes (user_id, nama_kelas) values ('00000000-0000-0000-0000-0000000000e1', 'K1'), ('00000000-0000-0000-0000-0000000000e1', 'K2');
do $$ begin
  begin
    insert into public.classes (user_id, nama_kelas) values ('00000000-0000-0000-0000-0000000000e1', 'K3');
    insert into hasil values ('kelas ke-3 gratis ditolak', false);
  exception when others then insert into hasil values ('kelas ke-3 gratis ditolak', sqlerrm like 'Hadir gratis maksimal 2 kelas%');
  end;
end $$;
do $$ begin
  begin
    perform public.server_edu('a@b.id', 'summary', '{}');
    insert into hasil values ('guru tidak bisa server_edu', false);
  exception when others then insert into hasil values ('guru tidak bisa server_edu', true);
  end;
end $$;
do $$ begin
  begin
    perform count(*) from edu.orders;
    insert into hasil values ('tabel edu tertutup', false);
  exception when others then insert into hasil values ('tabel edu tertutup', true);
  end;
end $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', false);
do $$ begin
  begin
    perform public.edu_order_submit((select o.id from (select null::uuid id) o), 'x', current_date);
    insert into hasil values ('tagihan orang lain', false);
  exception when others then insert into hasil values ('tagihan orang lain', true);
  end;
end $$;
select public.edu_order_create('school10', 'semester', null, 'SMK Contoh', 'edu-key-00000000002') as o2 \gset
select :'o2'::jsonb ->> 'order_id' as oid2, :'o2'::jsonb ->> 'total_amount' as tot2, :'o2'::jsonb ->> 'school_id' as sid \gset
do $$ begin
  begin
    perform public.edu_seat_invite((select (public.edu_me() -> 'schools' -> 0 ->> 'school_id')::uuid), 'guruc@x.id');
    insert into hasil values ('undang sebelum bayar ditolak', false);
  exception when others then insert into hasil values ('undang sebelum bayar ditolak', sqlerrm like 'Kursi guru sudah penuh%');
  end;
end $$;

reset role;
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
insert into hasil select 'menunggu 1', (public.server_edu('admin@rutusdev.com', 'summary', '{}') ->> 'payments_waiting')::int = 1;
\set ON_ERROR_STOP 0
select public.server_edu('admin@rutusdev.com', 'payment_confirm', jsonb_build_object('order_id', :'oid', 'expected_total', 1));
\set ON_ERROR_STOP 1
reset role;
insert into hasil select 'nominal salah ditolak', (select count(*) = 0 from edu.subscriptions);
set role service_role;
select public.server_edu('admin@rutusdev.com', 'payment_confirm', jsonb_build_object('order_id', :'oid', 'expected_total', :tot)) as c1 \gset
insert into hasil select 'konfirmasi', :'c1'::jsonb ->> 'ok' = 'true' and :'c1'::jsonb -> 'users' ? '00000000-0000-0000-0000-0000000000e1';
insert into hasil select 'konfirmasi ulang tidak dobel', public.server_edu('admin@rutusdev.com', 'payment_confirm', jsonb_build_object('order_id', :'oid', 'expected_total', :tot)) ->> 'replayed' = 'true';
reset role;
insert into hasil select 'satu langganan', (select count(*) = 1 from edu.subscriptions);
set role service_role;
select public.server_edu('admin@rutusdev.com', 'payment_confirm', jsonb_build_object('order_id', :'oid2', 'expected_total', (:'tot2')::int)) ->> 'ok';
insert into hasil select 'hak akses A complete 12 bulan', e ->> 'status' = 'active' and e ->> 'plan' = 'complete' and (e ->> 'valid_until')::timestamptz > now() + interval '11 months'
  from (select public.server_edu('admin@rutusdev.com', 'entitlement', '{"user_id":"00000000-0000-0000-0000-0000000000e1"}') e) x;
insert into hasil select 'grant kunci sama sekali', (public.server_edu('admin@rutusdev.com', 'grant', '{"email":"guruc@x.id","plan":"studio","days":30,"grant_key":"grant-key-000000001","note":"pilot"}') ->> 'ok') = 'true'
  and (public.server_edu('admin@rutusdev.com', 'grant', '{"email":"guruc@x.id","plan":"studio","days":30,"grant_key":"grant-key-000000001","note":"pilot"}') ->> 'replayed') = 'true'
;
reset role;
insert into hasil select 'grant satu baris', (select count(*) = 1 from edu.subscriptions where grant_key = 'grant-key-000000001');

reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', false);
insert into public.classes (user_id, nama_kelas) values ('00000000-0000-0000-0000-0000000000e1', 'K3');
insert into hasil select 'kelas ke-3 dengan complete', (select count(*) = 3 from public.classes);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', false);
insert into hasil select 'undang setelah bayar', public.edu_seat_invite(:'sid', 'GuruC@x.id') ->> 'added' = 'true';
insert into hasil select 'undang email belum terdaftar', public.edu_seat_invite(:'sid', 'baru@x.id') ->> 'invited' = 'true';
insert into hasil select 'B pemilik sekolah aktif', public.edu_me() -> 'entitlement' ->> 'plan' = 'school10';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e3","role":"authenticated"}', false);
insert into hasil select 'C kursi sekolah menang dari studio', public.edu_me() -> 'entitlement' ->> 'plan' = 'school10';
do $$ begin
  begin
    perform public.edu_seat_remove((select id from (select null::uuid id) x), 'guruc@x.id');
    insert into hasil values ('C tidak bisa kelola sekolah', false);
  exception when others then insert into hasil values ('C tidak bisa kelola sekolah', true);
  end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', false);
select public.edu_seat_remove(:'sid', 'guruc@x.id') ->> 'ok';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e3","role":"authenticated"}', false);
insert into hasil select 'C kembali ke studio', public.edu_me() -> 'entitlement' ->> 'plan' = 'studio';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', false);
select public.edu_order_create('studio', 'semester', null, null, 'edu-key-00000000011') ->> 'status';
select public.edu_order_create('studio', 'semester', null, null, 'edu-key-00000000012') ->> 'status';
select public.edu_order_create('studio', 'semester', null, null, 'edu-key-00000000013') ->> 'status';
do $$ begin
  begin
    perform public.edu_order_create('studio', 'semester', null, null, 'edu-key-00000000014');
    insert into hasil values ('maks 3 tagihan terbuka', false);
  exception when others then insert into hasil values ('maks 3 tagihan terbuka', sqlerrm like 'Masih ada 3 tagihan%');
  end;
end $$;
reset role;
insert into hasil select 'nominal terbuka unik', (select count(*) = count(distinct total_amount) from edu.orders where status in ('pending', 'submitted'));
insert into hasil select 'SADIRA kode 1-499', pg_get_functiondef('public.teacher_payment_create(uuid,integer,text)'::regprocedure) like '%random() * 499%';
update edu.subscriptions set starts_at = now() - interval '400 days', ends_at = now() - interval '130 days' where grant_key = 'grant-key-000000001';
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
insert into hasil select 'katalog paket publik', jsonb_array_length(public.server_edu('admin@rutusdev.com', 'plans', '{}') -> 'plans') = 4 and (public.server_edu('admin@rutusdev.com', 'plans', '{}') ->> 'sadira_price')::int = 50000;
insert into hasil select 'ended_users C', public.server_edu('admin@rutusdev.com', 'ended_users', '{}') ? '00000000-0000-0000-0000-0000000000e3';
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', false);
set role authenticated;
insert into hasil select 'status SADIRA di edu_me', public.edu_me() -> 'sadira' = '{"status":"none","price":50000}'::jsonb;
reset role;
select uji, ok from hasil where not ok or ok is null;
select case when bool_and(coalesce(ok, false)) then 'EDU PRO: semua uji lulus (' || count(*) || ')' else 'EDU PRO: ADA YANG GAGAL' end from hasil;
