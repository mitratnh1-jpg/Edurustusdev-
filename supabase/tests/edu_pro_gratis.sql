\set ON_ERROR_STOP 1
update edu.meta set v = 0 where k = 'trial_school_auto';
update edu.meta set v = 1 where k = 'trial_on';
update edu.plans set active = false where code in ('studio', 'complete', 'school10', 'school30');
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000f1', 'gratisA@x.id', now()),
  ('00000000-0000-0000-0000-0000000000f2', 'gratisB@x.id', now());
create temp table hasil (uji text, ok boolean);
grant all on hasil to authenticated, service_role;
insert into hasil select 'batas bawaan PRO Gratis jalan tengah', c ->> 'trial_students' = '30' and c ->> 'trial_submissions' = '60' and c ->> 'trial_cap_classes' = '1'
  and c ->> 'trial_month_attendance_sessions' = '24' and c ->> 'trial_month_journals' = '10' and c ->> 'trial_month_finances' = '30'
  and c ->> 'trial_docs' = '2' and c ->> 'trial_mb' = '20' and c ->> 'trial_approval' = '1' from (select edu.trial_cfg() c) x;
update edu.meta set v = x.v from (values ('trial_students', 60), ('trial_submissions', 120), ('trial_cap_classes', 2),
  ('trial_month_attendance_sessions', 40), ('trial_month_journals', 20), ('trial_month_finances', 50)) as x(k, v) where edu.meta.k = x.k;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}', false);
insert into hasil select 'akun baru menunggu persetujuan admin', e ->> 'status' = 'none' and (e ->> 'trial_pending')::boolean and public.edu_me() -> 'trial' = 'null'::jsonb
  from (select public.edu_me() -> 'entitlement' e) x;
do $$ begin
  begin
    insert into public.classes (user_id, nama_kelas) values ('00000000-0000-0000-0000-0000000000f1', 'Menunggu');
    insert into hasil values ('menunggu persetujuan: tidak bisa menambah kelas', false);
  exception when others then insert into hasil values ('menunggu persetujuan: tidak bisa menambah kelas', sqlerrm like '%menunggu persetujuan admin%');
  end;
end $$;
insert into hasil select 'katalog: PRO Guru 87rb/3 bln dan 348rb/thn, Sekolah 20 aktif, paket lama nonaktif',
  exists (select 1 from jsonb_array_elements(public.edu_me() -> 'plans') p where p ->> 'code' = 'guru' and (p ->> 'quarter_price')::int = 87000 and (p ->> 'year_price')::int = 348000)
  and exists (select 1 from jsonb_array_elements(public.edu_me() -> 'plans') p where p ->> 'code' = 'school20' and (p ->> 'seats')::int = 20 and (p ->> 'monthly_price')::int = 249000)
  and not exists (select 1 from jsonb_array_elements(public.edu_me() -> 'plans') p where p ->> 'code' in ('studio', 'complete', 'school10', 'school30'));
reset role;
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
insert into hasil select 'admin melihat daftar menunggu', exists (select 1 from jsonb_array_elements(public.server_edu_trial('admin@rutusdev.com', 'pending', '{}') -> 'users') u where u ->> 'email' = 'gratisa@x.id')
  and (public.server_edu_trial('admin@rutusdev.com', 'stats', '{}') ->> 'pending')::int >= 2;
do $$ begin
  begin
    perform public.server_edu_trial('admin@rutusdev.com', 'reject', '{"user_id":"00000000-0000-0000-0000-0000000000f2"}');
    insert into hasil values ('penolakan wajib alasan', false);
  exception when others then insert into hasil values ('penolakan wajib alasan', sqlerrm like '%alasan%');
  end;
end $$;
insert into hasil select 'admin menyetujui akun', public.server_edu_trial('admin@rutusdev.com', 'approve', '{"user_id":"00000000-0000-0000-0000-0000000000f1"}') ->> 'status' = 'approved';
reset role;
insert into hasil select 'persetujuan tercatat di audit', exists (select 1 from edu.audit where action = 'trial_approve' and user_id = '00000000-0000-0000-0000-0000000000f1');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}', false);
insert into hasil select 'akun baru dapat PRO Gratis', e ->> 'status' = 'active' and e ->> 'plan' = 'trial' and (e ->> 'trial')::boolean
  and e -> 'features' ? 'hadir' and e -> 'features' ? 'quiz-studio' and e -> 'features' ? 'lesson-planner'
  and (e ->> 'docs_limit')::int = 2 and (e ->> 'storage_mb')::int = 20 and (e ->> 'trial_students')::int = 60 and (e ->> 'submissions_month')::int = 120
  from (select public.edu_me() -> 'entitlement' e) x;
insert into hasil select 'dasbor: kuota murid awal 0 dari 60', (t ->> 'students_used')::int = 0 and (t ->> 'students_cap')::int = 60 and (t -> 'caps' ->> 'classes')::int = 2
  from (select public.edu_me() -> 'trial' t) x;
insert into public.classes (id, user_id, nama_kelas) values
  ('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-0000000000f1', 'K1'),
  ('00000000-0000-0000-0000-00000000c002', '00000000-0000-0000-0000-0000000000f1', 'K2');
do $$ begin
  begin
    insert into public.classes (id, user_id, nama_kelas) values ('00000000-0000-0000-0000-00000000c003', '00000000-0000-0000-0000-0000000000f1', 'K3');
    insert into hasil values ('PRO Gratis: kelas ke-3 ditolak', false);
  exception when others then insert into hasil values ('PRO Gratis: kelas ke-3 ditolak', sqlerrm like 'Batas PRO Gratis 2 kelas%');
  end;
end $$;
update public.classes set nama_kelas = 'K1 baru' where id = '00000000-0000-0000-0000-00000000c001';
insert into hasil select 'kelas lama tetap bisa diubah', exists (select 1 from public.classes where nama_kelas = 'K1 baru');
insert into public.students (user_id, class_id, nama, no_urut)
  select '00000000-0000-0000-0000-0000000000f1', case when g <= 30 then '00000000-0000-0000-0000-00000000c001'::uuid else '00000000-0000-0000-0000-00000000c002'::uuid end, 'Murid ' || g, g
  from generate_series(1, 60) g;
insert into hasil select '60 murid diterima', (public.edu_me() -> 'trial' ->> 'students_used')::int = 60;
do $$ begin
  begin
    insert into public.students (user_id, class_id, nama) values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000c002', 'Murid 61');
    insert into hasil values ('murid ke-61 ditolak', false);
  exception when others then insert into hasil values ('murid ke-61 ditolak', sqlerrm like 'Akun tanpa paket berbayar memakai batas PRO Gratis: 60 murid, sudah terpakai 60 dari 60.%');
  end;
end $$;
do $$ begin
  begin
    insert into public.students (user_id, class_id, nama) select '00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000c002', 'Massal ' || g from generate_series(1, 5) g;
    insert into hasil values ('impor massal melewati kuota ditolak utuh', false);
  exception when others then insert into hasil values ('impor massal melewati kuota ditolak utuh', (select count(*) from public.students where user_id = '00000000-0000-0000-0000-0000000000f1') = 60);
  end;
end $$;
update public.students set nama = 'Murid Satu' where user_id = '00000000-0000-0000-0000-0000000000f1' and no_urut = 1 and class_id = '00000000-0000-0000-0000-00000000c001';
insert into hasil select 'murid lama tetap bisa diubah', exists (select 1 from public.students where nama = 'Murid Satu');
insert into public.students (id, user_id, class_id, nama)
  select id, user_id, class_id, nama || ' (upsert)' from public.students where user_id = '00000000-0000-0000-0000-0000000000f1' limit 1
  on conflict (id) do update set nama = excluded.nama;
insert into hasil select 'upsert murid lama saat penuh tetap boleh', exists (select 1 from public.students where nama like '%(upsert)');
delete from public.students where user_id = '00000000-0000-0000-0000-0000000000f1' and nama = 'Murid 60';
do $$ begin
  begin
    insert into public.students (user_id, class_id, nama) values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000c002', 'Pengganti');
    insert into hasil values ('hapus murid tidak mengembalikan kuota', false);
  exception when others then insert into hasil values ('hapus murid tidak mengembalikan kuota', sqlerrm like '%tidak mengembalikan kuota%');
  end;
end $$;
insert into hasil select 'dasbor: kuota terpakai 60, terdaftar 59', (m -> 'trial' ->> 'students_used')::int = 60 and (m ->> 'hadir_students')::int = 59 from (select public.edu_me() m) x;
do $$ begin
  begin
    insert into edu.student_quota (user_id, used) values ('00000000-0000-0000-0000-0000000000f1', 0);
    insert into hasil values ('guru tidak bisa menulis ledger kuota', false);
  exception when others then insert into hasil values ('guru tidak bisa menulis ledger kuota', true);
  end;
end $$;
do $$ begin
  begin
    perform edu.student_quota_take('00000000-0000-0000-0000-0000000000f2', -60, 'curang');
    insert into hasil values ('guru tidak bisa memanggil fungsi kuota langsung', false);
  exception when others then insert into hasil values ('guru tidak bisa memanggil fungsi kuota langsung', true);
  end;
end $$;

insert into public.attendance_sessions (user_id, class_id, tanggal)
  select '00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000c001', current_date from generate_series(1, 40);
insert into hasil select '40 sesi presensi bulan ini diterima', (public.edu_me() -> 'trial' ->> 'attendance_sessions')::int = 40;
do $$ begin
  begin
    insert into public.attendance_sessions (user_id, class_id, tanggal) values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000c002', current_date);
    insert into hasil values ('sesi presensi ke-41 bulan ini ditolak', false);
  exception when others then insert into hasil values ('sesi presensi ke-41 bulan ini ditolak', sqlerrm like 'Batas PRO Gratis 40 sesi presensi per bulan%diisi ulang%');
  end;
end $$;
update public.attendance_sessions set created_at = now() - interval '40 days' where user_id = '00000000-0000-0000-0000-0000000000f1';
insert into hasil select 'guru tidak bisa memundurkan waktu sesi', (public.edu_me() -> 'trial' ->> 'attendance_sessions')::int = 40;
reset role;
select set_config('request.jwt.claims', '', false);
update public.attendance_sessions set created_at = now() - interval '40 days' where user_id = '00000000-0000-0000-0000-0000000000f1';
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}', false);
insert into public.attendance_sessions (user_id, class_id, tanggal) values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000c002', current_date);
insert into hasil select 'batas sesi diisi ulang bulan berikutnya', (public.edu_me() -> 'trial' ->> 'attendance_sessions')::int = 1;
insert into public.journals (user_id, class_id, tanggal) select '00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000c001', current_date from generate_series(1, 20);
do $$ begin
  begin
    insert into public.journals (user_id, class_id, tanggal) values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000c001', current_date);
    insert into hasil values ('jurnal ke-21 bulan ini ditolak', false);
  exception when others then insert into hasil values ('jurnal ke-21 bulan ini ditolak', sqlerrm like 'Batas PRO Gratis 20 jurnal per bulan%');
  end;
end $$;

reset role;
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
do $$ begin
  begin
    perform public.server_edu_trial('admin@rutusdev.com', 'restore', '{"user_id":"00000000-0000-0000-0000-0000000000f1","amount":1}');
    insert into hasil values ('pemulihan kuota wajib alasan', false);
  exception when others then insert into hasil values ('pemulihan kuota wajib alasan', sqlerrm like '%alasan%');
  end;
end $$;
insert into hasil select 'admin memulihkan 1 kuota murid', (public.server_edu_trial('admin@rutusdev.com', 'restore', '{"user_id":"00000000-0000-0000-0000-0000000000f1","amount":1,"reason":"murid terhapus tidak sengaja"}') ->> 'students_used')::int = 59;
insert into hasil select 'pemakaian per akun untuk admin', (u ->> 'students_used')::int = 59 and (u -> 'activity' ->> 'attendance_sessions_total')::int = 41
  and (u -> 'activity' ->> 'journals')::int = 20 and jsonb_array_length(u -> 'log') >= 2
  from (select public.server_edu_trial('admin@rutusdev.com', 'usage', '{"user_id":"00000000-0000-0000-0000-0000000000f1"}') u) x;
insert into hasil select 'statistik PRO Gratis', (x ->> 'with_students')::int >= 1 and (x -> 'cfg' ->> 'trial_students')::int = 60 and (x -> 'cfg' ->> 'trial_cap_classes')::int = 2
  and (x ->> 'sessions_month')::int >= 1
  from (select public.server_edu_trial('admin@rutusdev.com', 'stats', '{}') x) y;
insert into hasil select 'admin ubah batas kelas', public.server_edu_trial('admin@rutusdev.com', 'cfg_set', '{"key":"trial_cap_classes","value":3,"reason":"uji batas kelas"}') ->> 'ok' = 'true';
do $$ begin
  begin
    perform public.server_edu_trial('admin@rutusdev.com', 'cfg_set', '{"key":"catalog","value":1,"reason":"uji kunci liar"}');
    insert into hasil values ('kunci pengaturan di luar daftar ditolak', false);
  exception when others then insert into hasil values ('kunci pengaturan di luar daftar ditolak', true);
  end;
end $$;
reset role;
insert into hasil select 'pemulihan dan pengaturan tercatat di audit',
  exists (select 1 from edu.audit where action = 'trial_restore' and user_id = '00000000-0000-0000-0000-0000000000f1' and detail ->> 'reason' = 'murid terhapus tidak sengaja')
  and exists (select 1 from edu.audit where action = 'trial_cfg' and detail ->> 'key' = 'trial_cap_classes' and (detail ->> 'after')::int = 3);
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}', false);
insert into public.students (user_id, class_id, nama) values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000c002', 'Pengganti');
insert into hasil select 'setelah pemulihan satu murid bisa ditambah', (public.edu_me() -> 'trial' ->> 'students_used')::int = 60;
insert into public.classes (id, user_id, nama_kelas) values ('00000000-0000-0000-0000-00000000c003', '00000000-0000-0000-0000-0000000000f1', 'K3');
do $$ begin
  begin
    insert into public.classes (user_id, nama_kelas) values ('00000000-0000-0000-0000-0000000000f1', 'K4');
    insert into hasil values ('batas kelas mengikuti pengaturan admin', false);
  exception when others then insert into hasil values ('batas kelas mengikuti pengaturan admin', sqlerrm like 'Batas PRO Gratis 3 kelas%');
  end;
end $$;
do $$ begin
  begin
    perform public.server_edu_trial('admin@rutusdev.com', 'stats', '{}');
    insert into hasil values ('fungsi admin tertutup untuk guru', false);
  exception when others then insert into hasil values ('fungsi admin tertutup untuk guru', true);
  end;
end $$;

select public.edu_checkout(jsonb_build_array(jsonb_build_object('plan', 'guru', 'period', 'year')), 'edu-gratis-0000000001') as o \gset
insert into hasil select 'checkout PRO Guru tahunan pertama Rp319.000 + kode unik', (:'o'::jsonb ->> 'total_amount')::int - (:'o'::jsonb ->> 'unique_code')::int = 319000;
insert into hasil select 'tagihan belum dibayar tetap PRO Gratis', public.edu_me() -> 'entitlement' ->> 'plan' = 'trial';
reset role;
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
select public.server_edu('admin@rutusdev.com', 'payment_confirm',
  jsonb_build_object('order_id', :'o'::jsonb ->> 'order_id', 'expected_total', (:'o'::jsonb ->> 'total_amount')::int)) is not null as ok \gset
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}', false);
insert into hasil select 'setelah bayar: bukan PRO Gratis', e ->> 'plan' = 'guru' and (e ->> 'students_cap')::int = 200 and not coalesce((e ->> 'trial')::boolean, false) and public.edu_me() -> 'trial' = 'null'::jsonb
  from (select public.edu_me() -> 'entitlement' e) x;
insert into public.students (user_id, class_id, nama) values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000c003', 'Murid berbayar');
insert into public.classes (user_id, nama_kelas) values ('00000000-0000-0000-0000-0000000000f1', 'K4 berbayar');
insert into public.journals (user_id, class_id, tanggal) values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000c001', current_date);
insert into hasil select 'paket berbayar: murid, kelas, jurnal tanpa batas PRO Gratis', (public.edu_me() ->> 'hadir_students')::int = 61;
insert into public.students (user_id, class_id, nama) select '00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000c003', 'Tambahan ' || g from generate_series(1, 139) g;
do $$ begin
  begin
    insert into public.students (user_id, class_id, nama) values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000c003', 'Murid 201');
    insert into hasil values ('PRO Guru: murid ke-201 ditolak', false);
  exception when others then insert into hasil values ('PRO Guru: murid ke-201 ditolak', sqlerrm like '%maksimal 200 murid%');
  end;
end $$;
delete from public.students where user_id = '00000000-0000-0000-0000-0000000000f1' and nama = 'Tambahan 1';
insert into public.students (user_id, class_id, nama) values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000c003', 'Pengganti berbayar');
insert into hasil select 'PRO Guru: hapus murid membuka slot (dihitung murid terdaftar)', (public.edu_me() ->> 'hadir_students')::int = 200;
reset role;
update edu.subscriptions set starts_at = now() - interval '200 days', ends_at = now() - interval '130 days' where user_id = '00000000-0000-0000-0000-0000000000f1';
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}', false);
insert into hasil select 'pernah bayar lalu berakhir: tidak kembali ke PRO Gratis', public.edu_me() -> 'entitlement' ->> 'status' = 'none';

reset role;
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
select public.server_edu_trial('admin@rutusdev.com', 'reject', '{"user_id":"00000000-0000-0000-0000-0000000000f2","reason":"akun ganda uji"}') is not null as ok \gset
reset role;
insert into hasil select 'akun ditolak tidak mendapat PRO Gratis', e ->> 'status' = 'none' and (e ->> 'trial_rejected')::boolean and not e ? 'trial_pending' from (select edu.entitlement('00000000-0000-0000-0000-0000000000f2') e) x;
insert into edu.accounts (user_id, suspended_at, reason, actor) values ('00000000-0000-0000-0000-0000000000f2', now(), 'uji tangguh', 'uji');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f2","role":"authenticated"}', false);
insert into hasil select 'akun ditangguhkan tidak dapat PRO Gratis', e ->> 'status' = 'none' and (e ->> 'suspended')::boolean from (select public.edu_me() -> 'entitlement' e) x;
reset role;
delete from edu.accounts where user_id = '00000000-0000-0000-0000-0000000000f2';
update edu.meta set v = 0 where k = 'trial_on';
insert into hasil select 'PRO Gratis bisa dimatikan admin', edu.entitlement('00000000-0000-0000-0000-0000000000f2') ->> 'status' = 'none';
update edu.meta set v = 1 where k = 'trial_on';
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
insert into hasil select 'purge tidak menghapus akun PRO Gratis', not (public.server_edu('admin@rutusdev.com', 'purge_check', '{"user_ids":["00000000-0000-0000-0000-0000000000f2"]}') ? '00000000-0000-0000-0000-0000000000f2');
reset role;

select uji, ok from hasil where not ok or ok is null;
select case when bool_and(coalesce(ok, false)) then 'PRO GRATIS: semua uji lulus (' || count(*) || ')' else 'PRO GRATIS: ADA YANG GAGAL' end from hasil;
