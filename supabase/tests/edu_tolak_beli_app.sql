\set ON_ERROR_STOP 1
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'appguru@x.id', '{"display_name":"Guru App"}');
update edu.meta set v = 0 where k in ('trial_on', 'sadira_free');
update edu.plans set active = true where code in ('studio', 'complete');
create temp table hasil (uji text, ok boolean);
grant all on hasil to authenticated, service_role;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal1"}', false);
select public.register_teacher('Guru App', 'SD App', 'SD-APP', '0812', '');
reset role;
set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
select public.server_admin('admin@rutusdev.com', 'school_save', '{"name":"SD App","school_code":"SD-APP","status":"active"}') ->> 'school_id' as sb \gset
select public.server_admin('admin@rutusdev.com', 'class_save', json_build_object('school_id', :'sb', 'class_name', 'VI A', 'academic_year', '2026/2027', 'status', 'active')::jsonb) ->> 'class_id' as cb \gset
reset role;
select r.id as rid from sadira.teacher_registrations r where r.user_id = '00000000-0000-0000-0000-0000000000a1' \gset
set role service_role;
select public.server_admin('admin@rutusdev.com', 'review_registration', json_build_object('registration_id', :'rid', 'decision', 'approve', 'school_id', :'sb', 'class_ids', json_build_array(:'cb'))::jsonb) ->> 'ok';
reset role;

create temp table origins (label text, headers text, blocked boolean);
insert into origins values
  ('host app', '{"origin":"https://app.edu.rutusdev.com"}', true),
  ('host app huruf besar + garis miring', '{"origin":"HTTPS://APP.EDU.RUTUSDEV.COM/"}', true),
  ('host web', '{"origin":"https://edu.rutusdev.com"}', false),
  ('tanpa origin (server)', '', false),
  ('header rusak', 'bukan-json', false),
  ('subdomain mirip', '{"origin":"https://app.edu.rutusdev.com.jahat.example"}', false);
grant select on origins to authenticated;

create temp table jalan (n integer, fn text, label text, blocked boolean, kunci text, msg text);
grant all on jalan to authenticated;
select set_config('app.sb', :'sb', false);

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal1"}', false);
do $$
declare
  r record;
  n integer := 0;
  k text;
  o jsonb;
  msg text;
begin
  for r in select * from origins loop
    n := n + 1;
    perform set_config('request.headers', r.headers, true);
    k := 'tolak-app-edu-' || lpad(n::text, 6, '0');
    begin
      o := public.edu_checkout(jsonb_build_array(jsonb_build_object('plan', 'studio', 'period', 'semester')), k);
      msg := null;
      perform set_config('request.headers', '{"origin":"https://edu.rutusdev.com"}', true);
      perform public.edu_order_cancel((o ->> 'order_id')::uuid);
      perform set_config('request.headers', r.headers, true);
    exception when others then msg := sqlerrm;
    end;
    insert into jalan values (n, 'edu_checkout', r.label, r.blocked, k, msg);
    k := 'tolak-app-sad-' || lpad(n::text, 6, '0');
    begin
      o := public.teacher_payment_create(current_setting('app.sb')::uuid, 1, k);
      msg := null;
      perform set_config('request.headers', '{"origin":"https://edu.rutusdev.com"}', true);
      perform public.teacher_payment_cancel((o ->> 'order_id')::uuid);
      perform set_config('request.headers', r.headers, true);
    exception when others then msg := sqlerrm;
    end;
    insert into jalan values (n, 'teacher_payment_create', r.label, r.blocked, k, msg);
  end loop;
  perform set_config('request.headers', '{"origin":"https://app.edu.rutusdev.com"}', true);
  for r in select * from (values ('edu_order_submit'), ('edu_order_cancel'), ('teacher_payment_submit'), ('teacher_payment_cancel')) v(fn) loop
    begin
      if r.fn = 'edu_order_submit' then perform public.edu_order_submit('00000000-0000-0000-0000-000000000000', 'Guru App', current_date);
      elsif r.fn = 'edu_order_cancel' then perform public.edu_order_cancel('00000000-0000-0000-0000-000000000000');
      elsif r.fn = 'teacher_payment_submit' then perform public.teacher_payment_submit('00000000-0000-0000-0000-000000000000', 'Guru App', current_date);
      else perform public.teacher_payment_cancel('00000000-0000-0000-0000-000000000000');
      end if;
      msg := null;
    exception when others then msg := sqlerrm;
    end;
    insert into jalan values (0, r.fn, 'host app', true, null, msg);
  end loop;
  begin
    perform edu.assert_not_app_origin();
    msg := null;
  exception when others then msg := sqlerrm;
  end;
  insert into jalan values (-1, 'assert langsung', 'authenticated', true, null, msg);
end $$;
reset role;

insert into hasil select j.fn || ': ' || j.label || case when j.blocked then ' ditolak' else ' diterima' end,
  case when j.blocked then j.msg like 'Pembelian tidak tersedia di aplikasi%' and not exists (select 1 from edu.orders o where o.idempotency_key = j.kunci) and not exists (select 1 from sadira.payment_orders o where o.idempotency_key = j.kunci)
       else j.msg is null and (exists (select 1 from edu.orders o where o.idempotency_key = j.kunci) or exists (select 1 from sadira.payment_orders o where o.idempotency_key = j.kunci)) end
from jalan j where j.n > 0;
insert into hasil select j.fn || ': host app ditolak sebelum memeriksa tagihan', j.msg like 'Pembelian tidak tersedia di aplikasi%' from jalan j where j.n = 0;
insert into hasil select 'assert tidak bisa dipanggil langsung oleh authenticated', j.msg like 'permission denied%' from jalan j where j.n = -1;
insert into hasil select 'pembatalan dari host web tetap berjalan', (select status from edu.orders where idempotency_key = 'tolak-app-edu-000003') = 'cancelled' and (select status from sadira.payment_orders where idempotency_key = 'tolak-app-sad-000003') = 'cancelled';

select j.fn, j.label, j.msg from jalan j join hasil h on h.uji like j.fn || ': ' || j.label || '%' where not h.ok;
select uji, ok from hasil where not ok or ok is null;
select case when bool_and(coalesce(ok, false)) then 'TOLAK BELI APP: semua uji lulus (' || count(*) || ')' else 'TOLAK BELI APP: ADA YANG GAGAL' end from hasil;
