create or replace function public.edu_seat_invite(p_school_id uuid, p_email text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  em text := lower(btrim(coalesce(p_email, '')));
begin
  if not exists (select 1 from edu.schools where id = p_school_id and owner_id = auth.uid()) then
    raise exception 'Sekolah tidak ditemukan atau bukan milik Anda.' using errcode = '42501';
  end if;
  if char_length(em) > 200 or em !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Alamat email tidak valid.';
  end if;
  if not sadira.hit_limit('edu-invite', auth.uid()::text, 60, 3600) then
    raise exception 'Terlalu banyak undangan. Coba lagi nanti.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('edu-school:' || p_school_id::text, 0));
  if exists (select 1 from edu.seats t join auth.users u on u.id = t.user_id where t.school_id = p_school_id and lower(u.email) = em)
     or exists (select 1 from edu.invites where school_id = p_school_id and email = em) then
    return jsonb_build_object('ok', true, 'replayed', true);
  end if;
  if (select count(*) from edu.seats where school_id = p_school_id) + (select count(*) from edu.invites where school_id = p_school_id)
     >= edu.school_capacity(p_school_id) then
    raise exception 'Kursi guru sudah penuh untuk paket sekolah ini.';
  end if;
  insert into edu.invites (school_id, email) values (p_school_id, em);
  return jsonb_build_object('ok', true, 'invited', true);
end;
$$;
revoke all on function public.edu_seat_invite(uuid, text) from public, anon;
grant execute on function public.edu_seat_invite(uuid, text) to authenticated;

notify pgrst, 'reload schema';
