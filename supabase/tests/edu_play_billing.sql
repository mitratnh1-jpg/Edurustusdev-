\set ON_ERROR_STOP 1
update edu.meta set v = 0 where k = 'trial_on';
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'a@x.id'), ('00000000-0000-0000-0000-00000000000b', 'b@x.id');
insert into edu.play_products (product_id, plan_code, billing, active) values ('hadir_pro_guru', 'guru', 'auto', true), ('hadir_sekolah', 'school20', 'auto', true), ('lama', 'guru', 'prepaid', false);

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', false);
do $$ begin perform public.server_play('system@edu.rutusdev.com', 'config', '{}'); raise exception 'guru memanggil server_play'; exception when insufficient_privilege then null; end $$;
do $$ begin perform 1 from edu.play_purchases; raise exception 'guru membaca pembelian'; exception when insufficient_privilege then null; end $$;
reset role;
set role anon;
do $$ begin perform public.server_play('system@edu.rutusdev.com', 'config', '{}'); raise exception 'anon memanggil server_play'; exception when insufficient_privilege then null; end $$;
reset role;

set role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
select public.server_play('system@edu.rutusdev.com', 'config', '{}') ? 'products' as service_role_bisa;
reset role;
do $$ declare c jsonb := public.server_play('system@edu.rutusdev.com', 'config', '{"user_id":"00000000-0000-0000-0000-00000000000a"}'); begin
  if (c ->> 'on')::boolean then raise exception 'play billing harus mati secara bawaan'; end if;
  if jsonb_array_length(c -> 'products') <> 1 or c -> 'products' -> 0 ->> 'id' <> 'hadir_pro_guru' then raise exception 'produk sekolah atau nonaktif ikut tampil: %', c; end if;
  if (public.server_play('system@edu.rutusdev.com', 'intent', '{"user_id":"00000000-0000-0000-0000-00000000000a","product_id":"hadir_pro_guru"}') ->> 'error') <> 'off' then raise exception 'niat beli dibuat saat saklar mati'; end if;
end $$;
update edu.meta set v = 1 where k = 'play_billing_on';

do $$ declare r jsonb; h text := repeat('a', 64); begin
  perform public.server_play('system@edu.rutusdev.com', 'intent', '{"user_id":"00000000-0000-0000-0000-00000000000a","product_id":"hadir_pro_guru"}');
  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', '00000000-0000-0000-0000-00000000000a', 'token_hash', h, 'product_id', 'hadir_pro_guru', 'state', 'pending', 'ends_at', now() + interval '30 days'));
  if not (r ->> 'ok')::boolean or (r ->> 'access')::boolean then raise exception 'pending tidak boleh membuka akses: %', r; end if;
  if edu.entitlement('00000000-0000-0000-0000-00000000000a') ->> 'status' <> 'none' then raise exception 'pending membuka paket'; end if;

  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', '00000000-0000-0000-0000-00000000000a', 'token_hash', h, 'product_id', 'hadir_pro_guru', 'state', 'active', 'auto_renew', true, 'ends_at', now() + interval '30 days', 'base_plan_id', 'bulanan'));
  if not (r ->> 'access')::boolean then raise exception 'aktif harus membuka akses: %', r; end if;
  if edu.entitlement('00000000-0000-0000-0000-00000000000a') ->> 'plan' <> 'guru' then raise exception 'paket guru tidak aktif'; end if;
  if (select count(*) from edu.subscriptions where user_id = '00000000-0000-0000-0000-00000000000a' and source = 'google_play') <> 1 then raise exception 'langganan play tidak tercatat'; end if;

  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', '00000000-0000-0000-0000-00000000000a', 'token_hash', h, 'product_id', 'hadir_pro_guru', 'state', 'active', 'auto_renew', true, 'ends_at', now() + interval '30 days'));
  if (select count(*) from edu.subscriptions where user_id = '00000000-0000-0000-0000-00000000000a') <> 1 then raise exception 'token yang dikirim ulang menggandakan langganan'; end if;
  if (select ends_at from edu.subscriptions where grant_key = 'gp-' || substr(h, 1, 40)) > now() + interval '31 days' then raise exception 'token yang dikirim ulang memperpanjang langganan'; end if;

  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', '00000000-0000-0000-0000-00000000000b', 'token_hash', h, 'product_id', 'hadir_pro_guru', 'state', 'active', 'ends_at', now() + interval '30 days'));
  if r ->> 'error' <> 'owner' then raise exception 'token milik akun lain diterima: %', r; end if;
  if edu.entitlement('00000000-0000-0000-0000-00000000000b') ->> 'status' <> 'none' then raise exception 'akun lain ikut mendapat paket'; end if;

  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('token_hash', h, 'product_id', 'hadir_pro_guru', 'state', 'active', 'auto_renew', true, 'ends_at', now() + interval '60 days'));
  if (r ->> 'user_id')::uuid <> '00000000-0000-0000-0000-00000000000a' or not (r ->> 'access')::boolean then raise exception 'perpanjangan lewat notifikasi gagal: %', r; end if;
  if (select ends_at from edu.subscriptions where grant_key = 'gp-' || substr(h, 1, 40)) < now() + interval '59 days' then raise exception 'perpanjangan tidak tercatat'; end if;

  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('token_hash', h, 'product_id', 'hadir_pro_guru', 'state', 'canceled', 'auto_renew', false, 'ends_at', now() + interval '60 days'));
  if not (r ->> 'access')::boolean then raise exception 'pembatalan harus tetap aktif sampai akhir periode'; end if;

  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('token_hash', h, 'product_id', 'hadir_pro_guru', 'state', 'on_hold', 'ends_at', now() + interval '60 days'));
  if (r ->> 'access')::boolean or edu.entitlement('00000000-0000-0000-0000-00000000000a') ->> 'status' = 'active' then raise exception 'penahanan akun masih membuka akses'; end if;

  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('token_hash', h, 'product_id', 'hadir_pro_guru', 'state', 'active', 'ends_at', now() + interval '90 days'));
  if edu.entitlement('00000000-0000-0000-0000-00000000000a') ->> 'status' <> 'active' then raise exception 'pemulihan dari penahanan gagal'; end if;

  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('token_hash', h, 'product_id', 'hadir_pro_guru', 'state', 'revoked', 'ends_at', now() + interval '90 days'));
  if edu.entitlement('00000000-0000-0000-0000-00000000000a') ->> 'status' = 'active' then raise exception 'pengembalian dana masih membuka akses'; end if;

  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('token_hash', repeat('c', 64), 'product_id', 'hadir_pro_guru', 'state', 'active', 'ends_at', now() + interval '30 days'));
  if r ->> 'error' <> 'unknown' then raise exception 'notifikasi untuk token tak dikenal harus diabaikan: %', r; end if;
  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', '00000000-0000-0000-0000-00000000000b', 'token_hash', repeat('d', 64), 'product_id', 'hadir_sekolah', 'state', 'active', 'ends_at', now() + interval '30 days'));
  if r ->> 'error' <> 'product' then raise exception 'paket sekolah dijual lewat Play: %', r; end if;
  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', '00000000-0000-0000-0000-00000000000b', 'token_hash', repeat('d', 64), 'product_id', 'lama', 'state', 'active', 'ends_at', now() + interval '30 days'));
  if r ->> 'error' <> 'product' then raise exception 'produk nonaktif diterima untuk pembelian baru: %', r; end if;

  perform public.server_play('system@edu.rutusdev.com', 'intent', '{"user_id":"00000000-0000-0000-0000-00000000000b","product_id":"hadir_pro_guru"}');
  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', '00000000-0000-0000-0000-00000000000b', 'token_hash', repeat('e', 64), 'product_id', 'hadir_pro_guru', 'state', 'active', 'ends_at', now() + interval '30 days'));
  r := public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('user_id', '00000000-0000-0000-0000-00000000000b', 'token_hash', repeat('f', 64), 'linked_hash', repeat('e', 64), 'product_id', 'hadir_pro_guru', 'state', 'active', 'ends_at', now() + interval '365 days'));
  if (select count(*) from edu.subscriptions where user_id = '00000000-0000-0000-0000-00000000000b' and ends_at > now()) <> 1 then raise exception 'token lama setelah ganti paket masih aktif'; end if;
  if (select state from edu.play_purchases where token_hash = repeat('e', 64)) <> 'expired' then raise exception 'token lama tidak ditandai berakhir'; end if;

  r := public.server_play('system@edu.rutusdev.com', 'ack', jsonb_build_object('token_hash', repeat('f', 64)));
  if not (select acknowledged from edu.play_purchases where token_hash = repeat('f', 64)) then raise exception 'acknowledge tidak tersimpan'; end if;
  if (public.server_play('system@edu.rutusdev.com', 'apply', jsonb_build_object('token_hash', 'bukan', 'state', 'active')) ->> 'error') <> 'token' then raise exception 'hash tidak valid diterima'; end if;
  if jsonb_array_length(public.server_play('system@edu.rutusdev.com', 'config', '{"user_id":"00000000-0000-0000-0000-00000000000b"}') -> 'mine') <> 2 then raise exception 'riwayat pembelian akun salah'; end if;
end $$;

delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
do $$ begin if exists (select 1 from edu.play_purchases where user_id = '00000000-0000-0000-0000-00000000000a') then raise exception 'pembelian tidak ikut terhapus bersama akun'; end if; end $$;
select 'EDU PLAY BILLING: semua uji lulus';
