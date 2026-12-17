create or replace function edu.email_sekolah(p_email text, p_confirmed timestamptz) returns boolean
language sql immutable set search_path = '' as $$
  select p_confirmed is not null and coalesce(lower(btrim(p_email)), '') ~ '^[^[:space:]@]+@([a-z0-9-]+\.)+sch\.id$'
$$;

create or replace function edu.setuju_sekolah() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if edu.email_sekolah(new.email, new.email_confirmed_at) then
    insert into edu.trial_reviews (user_id, status, actor, reason, at)
    values (new.id, 'approved', 'otomatis', 'Email sekolah sch.id terverifikasi', now())
    on conflict (user_id) do nothing;
    if found then
      insert into edu.audit (actor, action, user_id, detail)
      values ('otomatis', 'trial_approve', new.id, jsonb_build_object('reason', 'Email sekolah sch.id terverifikasi'));
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists edu_setuju_sekolah on auth.users;
create trigger edu_setuju_sekolah
  after insert or update of email, email_confirmed_at on auth.users
  for each row execute function edu.setuju_sekolah();

with baru as (
  insert into edu.trial_reviews (user_id, status, actor, reason, at)
  select u.id, 'approved', 'otomatis', 'Email sekolah sch.id terverifikasi', now()
  from auth.users u
  where edu.email_sekolah(u.email, u.email_confirmed_at)
    and not exists (select 1 from edu.subscriptions s where s.user_id = u.id)
    and not exists (select 1 from edu.seats t where t.user_id = u.id)
  on conflict (user_id) do nothing
  returning user_id
)
insert into edu.audit (actor, action, user_id, detail)
select 'otomatis', 'trial_approve', b.user_id, jsonb_build_object('reason', 'Email sekolah sch.id terverifikasi')
from baru b;

revoke all on function edu.email_sekolah(text, timestamptz) from public, anon, authenticated;
revoke all on function edu.setuju_sekolah() from public, anon, authenticated;
