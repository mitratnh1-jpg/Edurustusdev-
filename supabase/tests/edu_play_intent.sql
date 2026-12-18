\set ON_ERROR_STOP 1
update edu.meta set v = 0 where k = 'trial_on';
update edu.meta set v = 1 where k = 'play_billing_on';
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'a@x.id'), ('00000000-0000-0000-0000-00000000000b', 'b@x.id');
insert into edu.play_products (product_id, plan_code, base_plan_id, active) values ('hadir_pro_guru', 'guru', 'monthly-prepaid', true), ('hadir_pro_guru_tahunan', 'guru', 'annual-prepaid', true), ('hadir_sekolah', 'school20', null, true);
select set_config('request.jwt.claims', '{"role":"service_role"}', false);

do $$ begin insert into edu.play_products (product_id, plan_code, base_plan_id) values ('salah_base', 'guru', 'Bulanan_Salah'); raise exception 'base plan tidak valid diterima'; exception when check_violation then null; end $$;
do $$ begin if (select billing from edu.play_products where product_id = 'hadir_pro_guru') <> 'prepaid' then raise exception 'bawaan produk harus prabayar'; end if; end $$;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', false);
do $$ begin perform 1 from edu.play_intents; raise exception 'guru membaca niat beli'; exception when insufficient_privilege then null; end $$;
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);

do $$ declare r jsonb; i text; A constant text := '00000000-0000-0000-0000-00000000000a'; B constant text := '00000000-0000-0000-0000-00000000000b'; n int; begin
  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', A, 'token_hash', repeat('1', 64), 'product_id', 'hadir_pro_guru', 'base_plan_id', 'monthly-prepaid', 'state', 'active', 'ends_at', now() + interval '30 days'));
  if r ->> 'error' <> 'intent' then raise exception 'token tanpa niat beli diklaim: %', r; end if;
  if edu.entitlement(A::uuid) ->> 'status' <> 'none' then raise exception 'token tanpa niat beli membuka paket'; end if;

  if (public.server_play('system@edu.rutusdev.com', 'intent', jsonb_build_object('user_id', A, 'product_id', 'hadir_sekolah')) ->> 'error') <> 'product' then raise exception 'niat beli paket sekolah diterima'; end if;
  if (public.server_play('system@edu.rutusdev.com', 'intent', jsonb_build_object('product_id', 'hadir_pro_guru')) ->> 'error') <> 'user' then raise exception 'niat beli tanpa akun diterima'; end if;

  i := public.server_play('system@edu.rutusdev.com', 'intent', jsonb_build_object('user_id', A, 'product_id', 'hadir_pro_guru')) ->> 'intent';
  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', B, 'intent', i, 'token_hash', repeat('1', 64), 'product_id', 'hadir_pro_guru', 'base_plan_id', 'monthly-prepaid', 'state', 'active', 'ends_at', now() + interval '30 days'));
  if r ->> 'error' <> 'intent' then raise exception 'niat beli akun lain dipakai: %', r; end if;
  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', A, 'intent', i, 'token_hash', repeat('1', 64), 'product_id', 'hadir_pro_guru_tahunan', 'base_plan_id', 'annual-prepaid', 'state', 'active', 'ends_at', now() + interval '365 days'));
  if r ->> 'error' <> 'intent' then raise exception 'niat beli produk lain dipakai: %', r; end if;
  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', A, 'intent', i, 'token_hash', repeat('1', 64), 'product_id', 'hadir_pro_guru', 'base_plan_id', 'annual-prepaid', 'state', 'active', 'ends_at', now() + interval '30 days'));
  if r ->> 'error' <> 'product' then raise exception 'base plan tidak cocok diterima: %', r; end if;
  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', A, 'intent', i, 'token_hash', repeat('1', 64), 'product_id', 'hadir_pro_guru', 'base_plan_id', 'monthly-prepaid', 'state', 'active', 'starts_at', now() - interval '1 day', 'ends_at', now() + interval '29 days'));
  if r ->> 'error' <> 'intent' then raise exception 'pembelian sebelum niat beli diklaim: %', r; end if;
  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', A, 'intent', i, 'token_hash', repeat('1', 64), 'product_id', 'hadir_pro_guru', 'base_plan_id', 'monthly-prepaid', 'state', 'active', 'auto_renew', false, 'ends_at', now() + interval '30 days'));
  if not (r ->> 'access')::boolean then raise exception 'klaim dengan niat beli gagal: %', r; end if;
  if (select used_at is null or token_hash <> repeat('1', 64) from edu.play_intents where id = i::uuid) then raise exception 'niat beli tidak ditandai terpakai'; end if;
  if edu.entitlement(A::uuid) ->> 'plan' <> 'guru' then raise exception 'paket prabayar tidak aktif'; end if;

  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', A, 'intent', i, 'token_hash', repeat('2', 64), 'product_id', 'hadir_pro_guru', 'base_plan_id', 'monthly-prepaid', 'state', 'active', 'ends_at', now() + interval '30 days'));
  if r ->> 'error' <> 'intent' then raise exception 'niat beli dipakai dua kali: %', r; end if;

  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', A, 'token_hash', repeat('1', 64), 'product_id', 'hadir_pro_guru', 'base_plan_id', 'monthly-prepaid', 'state', 'active', 'ends_at', now() + interval '30 days'));
  if not (r ->> 'ok')::boolean then raise exception 'sinkron ulang token milik sendiri gagal: %', r; end if;
  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', B, 'token_hash', repeat('1', 64), 'product_id', 'hadir_pro_guru', 'base_plan_id', 'monthly-prepaid', 'state', 'active', 'ends_at', now() + interval '30 days'));
  if r ->> 'error' <> 'owner' then raise exception 'token yang sudah diklaim dikaitkan ulang: %', r; end if;
  i := public.server_play('system@edu.rutusdev.com', 'intent', jsonb_build_object('user_id', B, 'product_id', 'hadir_pro_guru')) ->> 'intent';
  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', B, 'intent', i, 'token_hash', repeat('1', 64), 'product_id', 'hadir_pro_guru', 'base_plan_id', 'monthly-prepaid', 'state', 'active', 'ends_at', now() + interval '30 days'));
  if r ->> 'error' <> 'owner' then raise exception 'niat beli baru merebut token yang sudah diklaim: %', r; end if;

  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', A, 'token_hash', repeat('3', 64), 'linked_hash', repeat('1', 64), 'product_id', 'hadir_pro_guru', 'base_plan_id', 'monthly-prepaid', 'state', 'active', 'starts_at', now() - interval '5 days', 'ends_at', now() + interval '60 days'));
  if not (r ->> 'access')::boolean then raise exception 'perpanjangan prabayar dari token milik sendiri gagal: %', r; end if;
  if (select count(*) from edu.subscriptions where user_id = A::uuid and ends_at > now()) <> 1 or (select max(ends_at) from edu.subscriptions where user_id = A::uuid) < now() + interval '59 days' then raise exception 'perpanjangan prabayar tidak menggantikan token lama'; end if;
  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', B, 'token_hash', repeat('4', 64), 'linked_hash', repeat('3', 64), 'product_id', 'hadir_pro_guru', 'base_plan_id', 'monthly-prepaid', 'state', 'active', 'starts_at', now() - interval '5 days', 'ends_at', now() + interval '90 days'));
  if r ->> 'error' <> 'intent' then raise exception 'token turunan milik akun lain diklaim tanpa niat beli: %', r; end if;
  if (select ends_at from edu.subscriptions where grant_key = 'gp-' || substr(repeat('3', 64), 1, 40)) < now() then raise exception 'token akun lain ikut diakhiri'; end if;

  i := public.server_play('system@edu.rutusdev.com', 'intent', jsonb_build_object('user_id', A, 'product_id', 'hadir_pro_guru_tahunan')) ->> 'intent';
  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', A, 'token_hash', repeat('5', 64), 'product_id', 'hadir_pro_guru_tahunan', 'base_plan_id', 'annual-prepaid', 'state', 'active', 'ends_at', now() + interval '365 days'));
  if not (r ->> 'ok')::boolean then raise exception 'pemulihan memakai niat beli terbuka gagal: %', r; end if;
  if (select token_hash from edu.play_intents where id = i::uuid) <> repeat('5', 64) then raise exception 'pemulihan tidak menandai niat beli'; end if;
  if (select c ->> 'billing' from jsonb_array_elements(public.server_play('system@edu.rutusdev.com', 'config', jsonb_build_object('user_id', A)) -> 'mine') c limit 1) <> 'prepaid' then raise exception 'riwayat tidak menyebut prabayar'; end if;
  if (select count(*) from jsonb_array_elements(public.server_play('system@edu.rutusdev.com', 'config', '{}') -> 'products') c where c ->> 'base_plan' is not null) <> 2 then raise exception 'base plan tidak dikirim ke config'; end if;

  update edu.play_intents set expires_at = now() - interval '1 second' where user_id = B::uuid;
  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', B, 'token_hash', repeat('6', 64), 'product_id', 'hadir_pro_guru', 'base_plan_id', 'monthly-prepaid', 'state', 'active', 'ends_at', now() + interval '30 days'));
  if r ->> 'error' <> 'intent' then raise exception 'niat beli kedaluwarsa dipakai: %', r; end if;

  for n in 1..25 loop perform public.server_play('system@edu.rutusdev.com', 'intent', jsonb_build_object('user_id', B, 'product_id', 'hadir_pro_guru')); end loop;
  if (select count(*) from edu.play_intents where user_id = B::uuid and created_at > now() - interval '1 day') > 20 then raise exception 'batas niat beli harian tidak berlaku'; end if;
  if (public.server_play('system@edu.rutusdev.com', 'intent', jsonb_build_object('user_id', B, 'product_id', 'hadir_pro_guru')) ->> 'error') <> 'limit' then raise exception 'batas niat beli tidak memberi galat'; end if;
end $$;

delete from auth.users where id = '00000000-0000-0000-0000-00000000000b';
do $$ begin if exists (select 1 from edu.play_intents where user_id = '00000000-0000-0000-0000-00000000000b') then raise exception 'niat beli tidak ikut terhapus bersama akun'; end if; end $$;
select 'EDU PLAY INTENT: semua uji lulus';
