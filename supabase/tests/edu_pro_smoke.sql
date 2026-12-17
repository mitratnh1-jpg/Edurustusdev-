\set ON_ERROR_STOP 1
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e1', 'guruA@x.id'),
  ('00000000-0000-0000-0000-0000000000e2', 'guruB@x.id'),
  ('00000000-0000-0000-0000-0000000000e3', 'guruC@x.id'),
  ('00000000-0000-0000-0000-0000000000e4', 'guruD@x.id');
update edu.meta set v = 0 where k = 'trial_on';
update edu.plans set active = true where code in ('studio', 'complete', 'school10', 'school30');
create temp table hasil (uji text, ok boolean);
grant all on hasil to authenticated, service_role;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', false);
insert into hasil select 'awal tanpa paket', public.edu_me() -> 'entitlement' ->> 'status' = 'none';
insert into hasil select 'harga semester studio 234000', (select (p ->> 'semester_price')::int = 234000 from jsonb_array_elements(public.edu_me() -> 'plans') p where p ->> 'code' = 'studio');
select public.edu_checkout(jsonb_build_array(jsonb_build_object('plan', 'complete', 'period', 'year')), 'edu-key-00000000001') as o1 \gset
select :'o1'::jsonb ->> 'order_id' as oid, (:'o1'::jsonb ->> 'total_amount')::int as tot \gset
insert into hasil select 'kode unik 500-999', (:'o1'::jsonb ->> 'unique_code')::int between 500 and 999 and :tot = 690000 + (:'o1'::jsonb ->> 'unique_code')::int;
insert into hasil select 'idempoten', (x ->> 'order_id') = :'oid' and x ->> 'replayed' = 'true' from public.edu_checkout(jsonb_build_array(jsonb_build_object('plan', 'studio', 'period', 'semester')), 'edu-key-00000000001') x;
insert into public.classes (user_id, nama_kelas) values ('00000000-0000-0000-0000-0000000000e1', 'K1'), ('00000000-0000-0000-0000-0000000000e1', 'K2');
do $$ begin
  begin
    insert into public.classes (user_id, nama_kelas) values ('00000000-0000-0000-0000-0000000000e1', 'K3');
    insert into hasil values ('kelas ke-3 gratis ditolak', false);
  exception when others then insert into hasil values ('kelas ke-3 gratis ditolak', sqlerrm like 'Versi Free Hadir maksimal 2 kelas%');
  end;
end $$;
insert into hasil select 'kirim konfirmasi', public.edu_order_submit(:'oid', 'Guru A', (now() at time zone 'Asia/Jakarta')::date) ->> 'status' = 'submitted';
insert into hasil select 'kirim ulang idempoten', public.edu_order_submit(:'oid', 'Guru A', (now() at time zone 'Asia/Jakarta')::date) ->> 'replayed' = 'true';
insert into hasil select 'akses sementara setelah konfirmasi transfer', e ->> 'status' = 'active' and (e ->> 'provisional')::boolean and e -> 'features' ? 'lesson-planner' and e -> 'features' ? 'hadir'
  and (e ->> 'docs_limit')::int <= 5 and (e ->> 'storage_mb')::int <= 100 and (e ->> 'submissions_month')::int <= 100
  from (select public.edu_me() -> 'entitlement' e) x;
do $$ begin
  begin
    perform public.edu_order_cancel((select (o ->> 'order_id')::uuid from jsonb_array_elements(public.edu_me() -> 'orders') o where o ->> 'status' = 'submitted' limit 1));
    insert into hasil values ('tagihan terkonfirmasi tidak bisa dibatalkan', false);
  exception when others then insert into hasil values ('tagihan terkonfirmasi tidak bisa dibatalkan', sqlerrm like 'Tagihan yang sudah dikonfirmasi%');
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
select public.edu_checkout(jsonb_build_array(jsonb_build_object('plan', 'school10', 'period', 'semester', 'school_name', 'SMK Contoh')), 'edu-key-00000000002') as o2 \gset
select :'o2'::jsonb ->> 'order_id' as oid2, :'o2'::jsonb ->> 'total_amount' as tot2, :'o2'::jsonb -> 'items' -> 0 ->> 'school_id' as sid \gset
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
select public.edu_checkout(jsonb_build_array(jsonb_build_object('plan', 'studio', 'period', 'semester')), 'edu-key-00000000011') ->> 'status';
select public.edu_checkout(jsonb_build_array(jsonb_build_object('plan', 'studio', 'period', 'semester')), 'edu-key-00000000012') ->> 'status';
select public.edu_checkout(jsonb_build_array(jsonb_build_object('plan', 'studio', 'period', 'semester')), 'edu-key-00000000013') ->> 'status';
do $$ begin
  begin
    perform public.edu_checkout(jsonb_build_array(jsonb_build_object('plan', 'studio', 'period', 'semester')), 'edu-key-00000000014');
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
insert into hasil select 'katalog paket publik', jsonb_array_length(public.server_edu('admin@rutusdev.com', 'plans', '{}') -> 'plans') = 12 and (public.server_edu('admin@rutusdev.com', 'plans', '{}') ->> 'sadira_price')::int = 20000;
insert into hasil select 'ended_users C', public.server_edu('admin@rutusdev.com', 'ended_users', '{}') ? '00000000-0000-0000-0000-0000000000e3';
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', false);
set role authenticated;
insert into hasil select 'status SADIRA di edu_me', public.edu_me() -> 'sadira' = '{"status":"none","price":20000}'::jsonb;
reset role;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e4","role":"authenticated"}', false);
set role authenticated;
do $$ begin
  begin
    perform public.edu_checkout('[{"plan":"complete","period":"quarter"},{"plan":"lesson","period":"quarter"}]', 'edu-key-d0000000001');
    insert into hasil values ('ketengan yang sudah termasuk paket ditolak', false);
  exception when others then insert into hasil values ('ketengan yang sudah termasuk paket ditolak', sqlerrm like '%sudah termasuk%');
  end;
  begin
    perform public.edu_checkout('[{"plan":"lesson","period":"quarter"},{"plan":"lesson","period":"year"}]', 'edu-key-d0000000002');
    insert into hasil values ('paket ganda di keranjang ditolak', false);
  exception when others then insert into hasil values ('paket ganda di keranjang ditolak', sqlerrm like '%dua kali%');
  end;
end $$;
select public.edu_checkout('[{"plan":"lesson","period":"quarter"},{"plan":"hadir","period":"semester"}]', 'edu-key-d0000000003') as od \gset
select :'od'::jsonb ->> 'order_id' as oidd, (:'od'::jsonb ->> 'total_amount')::int as totd \gset
insert into hasil select 'checkout 2 ketengan satu tagihan', :totd = 60000 + 150000 + (:'od'::jsonb ->> 'unique_code')::int and jsonb_array_length(:'od'::jsonb -> 'items') = 2;
insert into hasil select 'ketengan belum aktif sebelum konfirmasi', public.edu_me() -> 'entitlement' ->> 'status' = 'none';
select public.edu_order_submit(:'oidd', 'Guru D', (now() at time zone 'Asia/Jakarta')::date) ->> 'status';
insert into hasil select 'ketengan hanya membuka aplikasi yang dibayar', e -> 'features' ? 'lesson-planner' and e -> 'features' ? 'hadir' and not (e -> 'features' ? 'quiz-studio') and not (e -> 'features' ? 'studio')
  from (select public.edu_me() -> 'entitlement' e) x;
reset role;
update edu.orders set submitted_at = now() - interval '8 days' where id = :'oidd';
set role authenticated;
insert into hasil select 'akses sementara habis setelah 7 hari', public.edu_me() -> 'entitlement' ->> 'status' <> 'active';
reset role;
update edu.orders set submitted_at = now() where id = :'oidd';
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
insert into hasil select 'tolak mengembalikan guru terdampak', public.server_edu('admin@rutusdev.com', 'payment_reject', jsonb_build_object('order_id', :'oidd', 'note', 'tidak ada mutasi')) -> 'users' ? '00000000-0000-0000-0000-0000000000e4';
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e4","role":"authenticated"}', false);
set role authenticated;
insert into hasil select 'ditolak: akses sementara dicabut', public.edu_me() -> 'entitlement' ->> 'status' = 'none';
select public.edu_checkout('[{"plan":"lesson","period":"quarter"}]', 'edu-key-d0000000004') as od2 \gset
select public.edu_order_submit((:'od2'::jsonb ->> 'order_id')::uuid, 'Guru D', (now() at time zone 'Asia/Jakarta')::date) ->> 'status';
insert into hasil select 'setelah ditolak tidak ada akses sementara 60 hari', public.edu_me() -> 'entitlement' ->> 'status' = 'none';
reset role;
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
select public.server_edu('admin@rutusdev.com', 'payment_confirm', jsonb_build_object('order_id', :'od2'::jsonb ->> 'order_id', 'expected_total', (:'od2'::jsonb ->> 'total_amount')::int)) ->> 'ok';
insert into hasil select 'ketengan aktif 1 bulan setelah bayar', e ->> 'status' = 'active' and not (e ->> 'provisional')::boolean and e -> 'features' = '["lesson-planner"]'::jsonb
  from (select public.server_edu('admin@rutusdev.com', 'entitlement', '{"user_id":"00000000-0000-0000-0000-0000000000e4"}') e) x;
reset role;
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
insert into hasil select 'harga lisensi aplikasi 20000, Hadir 25000', (select bool_and((p ->> 'monthly_price')::int = case when p ->> 'code' = 'hadir' then 25000 else 20000 end)
  from jsonb_array_elements(public.server_edu('admin@rutusdev.com', 'plans', '{}') -> 'plans') p where p ->> 'kind' = 'app');
insert into hasil select 'katalog punya versi', (public.server_edu('admin@rutusdev.com', 'plans', '{}') ->> 'version')::int >= 1;
select (public.server_edu('admin@rutusdev.com', 'plans', '{}') ->> 'version')::int as v0 \gset
do $$ begin
  begin
    perform public.server_edu('admin@rutusdev.com', 'plan_update', '{"code":"quiz","expected_price":19000,"monthly_price":25000,"reason":"uji harga"}');
    insert into hasil values ('ubah harga butuh harga lama cocok', false);
  exception when others then insert into hasil values ('ubah harga butuh harga lama cocok', sqlerrm like 'Harga sudah diubah%');
  end;
  begin
    perform public.server_edu('admin@rutusdev.com', 'plan_update', '{"code":"quiz","expected_price":20000,"monthly_price":25000}');
    insert into hasil values ('ubah harga butuh alasan', false);
  exception when others then insert into hasil values ('ubah harga butuh alasan', sqlerrm like 'Isi alasan%');
  end;
end $$;
insert into hasil select 'ubah harga tercatat', public.server_edu('admin@rutusdev.com', 'plan_update', '{"code":"quiz","expected_price":20000,"monthly_price":25000,"reason":"uji harga"}') ->> 'changed' = 'true'
  and (public.server_edu('admin@rutusdev.com', 'plans', '{}') ->> 'version')::int = :v0 + 1;
reset role;
insert into hasil select 'log harga sebelum/sesudah', (select count(*) = 1 from edu.price_log where plan_code = 'quiz' and actor = 'admin@rutusdev.com' and (before ->> 'monthly_price')::int = 20000 and (after ->> 'monthly_price')::int = 25000);
insert into hasil select 'tagihan lama tidak berubah', (select bool_and(amount = 60000 and months = 3) from edu.order_items where plan_code = 'lesson' and period = 'quarter');
insert into hasil select 'audit status tagihan', (select count(*) >= 3 from edu.audit where action in ('order_paid', 'order_rejected', 'order_submitted'))
  and exists (select 1 from edu.audit where action = 'order_paid' and actor = 'admin@rutusdev.com');
insert into hasil select 'audit kursi', exists (select 1 from edu.audit where action = 'seat_remove' and user_id = '00000000-0000-0000-0000-0000000000e3');
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
insert into hasil select 'cari email', (select count(*) = 1 from jsonb_array_elements(public.server_edu('admin@rutusdev.com', 'user_search', '{"q":"gurua"}')) x where x ->> 'email' = 'gurua@x.id');
insert into hasil select 'cari sekolah', (select count(*) >= 1 from jsonb_array_elements(public.server_edu('admin@rutusdev.com', 'user_search', '{"q":"smk cont"}')) x where x ->> 'email' = 'gurub@x.id');
insert into hasil select 'cari wildcard aman', jsonb_array_length(public.server_edu('admin@rutusdev.com', 'user_search', '{"q":"%%"}')) = 0;
insert into hasil select 'detail guru', d ->> 'email' = 'gurub@x.id' and jsonb_array_length(d -> 'subscriptions') >= 1 and jsonb_array_length(d -> 'schools') = 1
  from (select public.server_edu('admin@rutusdev.com', 'user_detail', '{"user_id":"00000000-0000-0000-0000-0000000000e2"}') d) x;
insert into hasil select 'metrik kontrak dan kursi', (m ->> 'contracts')::int >= 2 and (m ->> 'seats_capacity')::int = 10 and (m ->> 'seats_used')::int = 1 and (m ->> 'seats_left')::int = 9
  and (m ->> 'revenue_30d')::int > 0 and (m ->> 'schools')::int = 1
  from (select public.server_edu('admin@rutusdev.com', 'overview', '{}') -> 'metrics' m) x;
do $$ begin
  begin
    perform public.server_edu('admin@rutusdev.com', 'suspend', '{"user_id":"00000000-0000-0000-0000-0000000000e1"}');
    insert into hasil values ('tangguhkan butuh alasan', false);
  exception when others then insert into hasil values ('tangguhkan butuh alasan', sqlerrm like 'Isi alasan%');
  end;
end $$;
insert into hasil select 'tangguhkan akun', public.server_edu('admin@rutusdev.com', 'suspend', '{"user_id":"00000000-0000-0000-0000-0000000000e1","reason":"uji tangguh"}') -> 'users' ? '00000000-0000-0000-0000-0000000000e1';
insert into hasil select 'akun tertangguh tanpa akses', e ->> 'status' = 'none' and (e ->> 'suspended')::boolean
  from (select public.server_edu('admin@rutusdev.com', 'entitlement', '{"user_id":"00000000-0000-0000-0000-0000000000e1"}') e) x;
reset role;
insert into hasil select 'data tetap ada saat ditangguhkan', (select count(*) >= 1 from edu.subscriptions where user_id = '00000000-0000-0000-0000-0000000000e1');
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
select public.server_edu('admin@rutusdev.com', 'suspend', '{"user_id":"00000000-0000-0000-0000-0000000000e2","reason":"uji checkout"}') ->> 'ok';
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', false);
set role authenticated;
do $$ begin
  begin
    perform public.edu_checkout('[{"plan":"quiz","period":"quarter"}]', 'edu-key-s0000000001');
    insert into hasil values ('akun tertangguh tidak bisa checkout', false);
  exception when others then insert into hasil values ('akun tertangguh tidak bisa checkout', sqlerrm like '%ditangguhkan%');
  end;
end $$;
reset role;
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
select public.server_edu('admin@rutusdev.com', 'unsuspend', '{"user_id":"00000000-0000-0000-0000-0000000000e2","reason":"selesai uji"}') ->> 'ok';
select public.server_edu('admin@rutusdev.com', 'unsuspend', '{"user_id":"00000000-0000-0000-0000-0000000000e1","reason":"selesai uji"}') ->> 'ok';
insert into hasil select 'buka tangguh', public.server_edu('admin@rutusdev.com', 'entitlement', '{"user_id":"00000000-0000-0000-0000-0000000000e1"}') ->> 'status' = 'active';
insert into hasil select 'cabut akses', (r ->> 'revoked')::int >= 1 and r -> 'users' ? '00000000-0000-0000-0000-0000000000e4'
  from (select public.server_edu('admin@rutusdev.com', 'revoke', '{"user_id":"00000000-0000-0000-0000-0000000000e4","reason":"uji cabut"}') r) x;
insert into hasil select 'dicabut: tenggang, data tidak dihapus', e ->> 'status' = 'grace' and e ? 'delete_at'
  from (select public.server_edu('admin@rutusdev.com', 'entitlement', '{"user_id":"00000000-0000-0000-0000-0000000000e4"}') e) x;
insert into hasil select 'perpanjang dengan alasan', public.server_edu('admin@rutusdev.com', 'extend', '{"user_id":"00000000-0000-0000-0000-0000000000e4","plan":"lesson","days":14,"reason":"kompensasi gangguan","grant_key":"ext-key-0000000001"}') ->> 'ok' = 'true'
  and public.server_edu('admin@rutusdev.com', 'entitlement', '{"user_id":"00000000-0000-0000-0000-0000000000e4"}') ->> 'status' = 'active';
insert into hasil select 'perpanjang sekolah kembalikan kursi', public.server_edu('admin@rutusdev.com', 'extend', jsonb_build_object('school_id', :'sid', 'plan', 'school10', 'days', 30, 'reason', 'perpanjangan kontrak', 'grant_key', 'ext-key-0000000002')) -> 'users' ? '00000000-0000-0000-0000-0000000000e2';
insert into hasil select 'ekspor pelanggan', jsonb_array_length(public.server_edu('admin@rutusdev.com', 'customers_export', '{}')) >= 3;
reset role;
insert into hasil select 'audit tindakan admin', (select count(distinct action) = 5 from edu.audit where action in ('suspend', 'unsuspend', 'revoke', 'extend', 'plan_update') and actor = 'admin@rutusdev.com');
insert into hasil select 'tabel audit tertutup', not has_table_privilege('authenticated', 'edu.audit', 'select') and not has_table_privilege('anon', 'edu.price_log', 'select');

set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
insert into hasil select 'laporan 12 bulan', jsonb_array_length(r -> 'months') = 12 and (r -> 'months' -> 11 ->> 'revenue')::int > 0
  and (r ->> 'mrr')::int > 0 and (select (x ->> 'seats_used_avg')::numeric = 1 from jsonb_array_elements(r -> 'by_plan') x where x ->> 'plan' = 'school10')
  from (select public.server_edu_report('admin@rutusdev.com', 'reports', '{}') r) z;
insert into hasil select 'laporan churn: grant C berakhir', (select sum((m ->> 'churned')::int) >= 1 from jsonb_array_elements(public.server_edu_report('admin@rutusdev.com', 'reports', '{}') -> 'months') m);
insert into hasil select 'cek integritas bersih', (i ->> 'paid_without_subscription')::int = 0 and (i ->> 'items_total_mismatch')::int = 0 and (i ->> 'total_mismatch')::int = 0
  and (i ->> 'subs_bad_range')::int = 0 and (i ->> 'open_duplicate_totals')::int = 0
  from (select public.server_edu_report('admin@rutusdev.com', 'integrity', '{}') i) z;
reset role;
set role authenticated;
do $$ begin
  begin
    perform public.server_edu_report('a@b.id', 'reports', '{}');
    insert into hasil values ('guru tidak bisa laporan', false);
  exception when others then insert into hasil values ('guru tidak bisa laporan', true);
  end;
end $$;
reset role;

set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
do $$ begin
  begin
    perform public.server_edu('admin@rutusdev.com', 'plan_update', '{"code":"hadir","expected_price":25000,"monthly_price":49500,"reason":"uji kelipatan"}');
    insert into hasil values ('harga bukan kelipatan 1000 ditolak', false);
  exception when others then insert into hasil values ('harga bukan kelipatan 1000 ditolak', sqlerrm like 'Harga harus kelipatan%');
  end;
end $$;
insert into hasil select 'kuota kiriman x4', (select bool_and((p ->> 'submissions_month')::int in (0, 1200, 2400)) and bool_or((p ->> 'submissions_month')::int = 2400)
  from jsonb_array_elements(public.server_edu('admin@rutusdev.com', 'plans', '{}') -> 'plans') p);
insert into hasil select 'harga 3 bulan di katalog', (select bool_and((p ->> 'quarter_price')::int = (p ->> 'monthly_price')::int * 3) from jsonb_array_elements(public.server_edu('admin@rutusdev.com', 'plans', '{}') -> 'plans') p);
reset role;
insert into hasil select 'semua harga kelipatan 1000', not exists (select 1 from edu.plans where monthly_price % 1000 <> 0);
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e4","role":"authenticated"}', false);
do $$ begin
  begin
    perform public.edu_checkout('[{"plan":"quiz","period":"month"}]', 'edu-key-d0000000099');
    insert into hasil values ('periode 1 bulan ditolak', false);
  exception when others then insert into hasil values ('periode 1 bulan ditolak', sqlerrm like 'Pilih periode 3, 6, atau 12 bulan%');
  end;
end $$;
select public.edu_checkout('[{"plan":"quiz","period":"quarter"}]', 'edu-key-d0000000098') as oq \gset
select public.edu_order_submit((:'oq'::jsonb ->> 'order_id')::uuid, 'Guru D', (now() at time zone 'Asia/Jakarta')::date) ->> 'status';
reset role;
update edu.orders set submitted_at = now() - interval '15 days' where id = (:'oq'::jsonb ->> 'order_id')::uuid;
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
insert into hasil select 'tagihan usang di antrean admin', exists (select 1 from jsonb_array_elements(public.server_edu('admin@rutusdev.com', 'overview', '{}') -> 'stale') x
  where x ->> 'order_id' = :'oq'::jsonb ->> 'order_id' and x ->> 'status' = 'expired');
reset role;
insert into hasil select 'submitted 14 hari kedaluwarsa', (select status = 'expired' from edu.orders where id = (:'oq'::jsonb ->> 'order_id')::uuid);
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
select set_config('uji.oq', :'oq'::jsonb ->> 'order_id', false);
do $$ begin
  begin
    perform public.server_edu('admin@rutusdev.com', 'payment_confirm', jsonb_build_object('order_id', current_setting('uji.oq'), 'expected_total', 1));
    insert into hasil values ('konfirmasi nominal mutasi salah ditolak', false);
  exception when others then insert into hasil values ('konfirmasi nominal mutasi salah ditolak', sqlerrm like 'Nominal tidak cocok%');
  end;
end $$;
insert into hasil select 'tagihan usang tetap bisa dikonfirmasi', public.server_edu('admin@rutusdev.com', 'payment_confirm', jsonb_build_object('order_id', :'oq'::jsonb ->> 'order_id', 'expected_total', (:'oq'::jsonb ->> 'total_amount')::int)) ->> 'ok' = 'true';
insert into hasil select 'purge: akun aktif tidak dihapus', not (public.server_edu('admin@rutusdev.com', 'purge_check', '{"user_ids":["00000000-0000-0000-0000-0000000000e1","00000000-0000-0000-0000-0000000000ff"]}') ? '00000000-0000-0000-0000-0000000000e1');
insert into hasil select 'purge: akun hilang dihapus', public.server_edu('admin@rutusdev.com', 'purge_check', '{"user_ids":["00000000-0000-0000-0000-0000000000ff"]}') ? '00000000-0000-0000-0000-0000000000ff';
reset role;
insert into auth.users (id, email, created_at) values ('00000000-0000-0000-0000-0000000000e9', 'gurue@x.id', now() - interval '200 days');
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
insert into hasil select 'purge: akun tanpa langganan 200 hari dihapus', public.server_edu('admin@rutusdev.com', 'purge_check', '{"user_ids":["00000000-0000-0000-0000-0000000000e9","00000000-0000-0000-0000-0000000000e4"]}') = '["00000000-0000-0000-0000-0000000000e9"]'::jsonb;
reset role;

select uji, ok from hasil where not ok or ok is null;
select case when bool_and(coalesce(ok, false)) then 'EDU PRO: semua uji lulus (' || count(*) || ')' else 'EDU PRO: ADA YANG GAGAL' end from hasil;
