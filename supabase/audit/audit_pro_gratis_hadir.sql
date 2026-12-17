with
cfg as (select k, v from edu.meta where k like 'trial\_%' or k = 'sadira_free'),
tbl(t) as (values ('profiles'), ('classes'), ('students'), ('attendance_sessions'), ('attendance_records'), ('grades'), ('journals'), ('finances')),
need_trg(t, g) as (values
  ('classes', 'hadir_class_limit'), ('classes', 'hadir_trial_pending'), ('classes', 'hadir_trial_volume'),
  ('students', 'hadir_student_limit'),
  ('attendance_sessions', 'hadir_trial_pending'), ('attendance_sessions', 'hadir_trial_volume'),
  ('journals', 'hadir_trial_pending'), ('journals', 'hadir_trial_volume'),
  ('finances', 'hadir_trial_pending'), ('finances', 'hadir_trial_volume')),
need_fn(f) as (values ('edu.entitlement(uuid)'), ('edu.user_state(uuid)'), ('edu.students_used(uuid)'), ('edu.trial_cfg()'),
  ('public.hadir_class_limit()'), ('public.hadir_trial_volume()'), ('public.hadir_trial_pending()'), ('public.hadir_student_limit()')),
u as (
  select au.id, au.email, edu.user_state(au.id) as st, edu.entitlement(au.id) as e,
    (select count(*) from public.classes c where c.user_id = au.id) as kelas,
    (select count(*) from public.students s where s.user_id = au.id) as murid_aktif,
    edu.students_used(au.id) as murid_terpakai
  from auth.users au
)
select * from (
  select 1 as urut, 'Pengaturan' as bagian, 'edu.meta ' || k as cek, v::text as hasil,
    case k when 'trial_cap_classes' then case when v = 1 then 'OK' else 'PERIKSA: diharapkan 1' end
           when 'trial_students' then case when v = 30 then 'OK' else 'PERIKSA: diharapkan 30' end
           else '' end as catatan
  from cfg
  union all
  select 2, 'Pengaturan', 'edu.meta trial_cap_classes ada', case when exists (select 1 from cfg where k = 'trial_cap_classes') then 'ya' else 'TIDAK' end,
    case when exists (select 1 from cfg where k = 'trial_cap_classes') then 'OK' else 'MASALAH: batas kelas kosong, kelas PRO Gratis tidak dibatasi' end
  union all
  select 3, 'Fungsi', f, case when to_regprocedure(f) is null then 'TIDAK ADA' else 'ada' end,
    case when to_regprocedure(f) is null then 'MASALAH: jalankan ulang migrasi edu_pro_gratis' else 'OK' end
  from need_fn
  union all
  select 4, 'Pemicu', 'public.' || n.t || ' · ' || n.g,
    case when g.tgname is null then 'TIDAK ADA' when g.tgenabled = 'D' then 'NONAKTIF' else 'aktif' end,
    case when g.tgname is null or g.tgenabled = 'D' then 'MASALAH: batas tidak berjalan' else 'OK' end
  from need_trg n
  left join pg_trigger g on g.tgrelid = to_regclass('public.' || n.t) and g.tgname = n.g and not g.tgisinternal
  union all
  select 5, 'Hak tabel', 'authenticated di public.' || t,
    concat_ws(',', case when has_table_privilege('authenticated', 'public.' || t, 'select') then 'select' end,
                   case when has_table_privilege('authenticated', 'public.' || t, 'insert') then 'insert' end,
                   case when has_table_privilege('authenticated', 'public.' || t, 'update') then 'update' end,
                   case when has_table_privilege('authenticated', 'public.' || t, 'delete') then 'delete' end),
    case when has_table_privilege('authenticated', 'public.' || t, 'select,insert,update,delete') then 'OK' else 'MASALAH: jalankan 20261228000000_hadir_hak_tabel.sql' end
  from tbl
  union all
  select 6, 'Hak tabel', 'anon di public.' || t,
    case when has_table_privilege('anon', 'public.' || t, 'select,insert,update,delete') then 'ADA AKSES' else 'tanpa akses' end,
    case when has_table_privilege('anon', 'public.' || t, 'select,insert,update,delete') then 'MASALAH: cabut akses anon' else 'OK' end
  from tbl
  union all
  select 7, 'RLS', 'public.' || t, case when c.relrowsecurity then 'aktif' else 'MATI' end,
    case when c.relrowsecurity then 'OK' else 'MASALAH: data guru bisa saling terlihat' end
  from tbl join pg_class c on c.oid = to_regclass('public.' || t)
  union all
  select 8, 'Pengguna', 'jumlah per status', st, count(*)::text from u group by st
  union all
  select 9, 'Pelanggaran', u.email, 'status ' || u.st || ' · ' || u.kelas || ' kelas · ' || u.murid_terpakai || ' murid terpakai',
    concat_ws('; ',
      case when u.kelas > coalesce((select v from cfg where k = 'trial_cap_classes'), 1) then 'kelas melebihi batas PRO Gratis' end,
      case when u.murid_terpakai > coalesce((select v from cfg where k = 'trial_students'), 30) then 'murid melebihi batas PRO Gratis' end)
  from u
  where u.st = 'trial'
    and (u.kelas > coalesce((select v from cfg where k = 'trial_cap_classes'), 1)
      or u.murid_terpakai > coalesce((select v from cfg where k = 'trial_students'), 30))
  union all
  select 10, 'Detail pengguna', u.email,
    'status ' || u.st || ' · paket ' || coalesce(u.e ->> 'plan_name', u.e ->> 'plan', '-') || ' · PRO Gratis ' || coalesce(u.e ->> 'trial', 'false'),
    u.kelas || ' kelas · ' || u.murid_aktif || ' murid aktif · ' || u.murid_terpakai || ' murid terpakai'
  from u
  where u.kelas > 0 or u.st in ('trial', 'pending', 'paid')
) a
order by urut, bagian, cek;
