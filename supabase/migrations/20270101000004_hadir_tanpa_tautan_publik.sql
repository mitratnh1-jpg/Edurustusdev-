do $$
begin
  if to_regclass('public.public_shares') is not null then
    execute 'revoke all on public.public_shares from public, anon, authenticated';
    execute 'update public.public_shares set revoked_at = now() where revoked_at is null';
    execute 'delete from public.public_shares';
  end if;
end $$;

drop function if exists public.get_public_share(text);
drop function if exists public.hadir_share_create(uuid, uuid, text[], integer);
drop table if exists public.public_shares;
