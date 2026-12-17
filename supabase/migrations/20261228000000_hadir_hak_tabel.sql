grant usage on schema public to authenticated;
grant select, insert, update, delete on table
  public.profiles, public.classes, public.students, public.attendance_sessions,
  public.attendance_records, public.grades, public.journals, public.finances
to authenticated;
revoke all on table
  public.profiles, public.classes, public.students, public.attendance_sessions,
  public.attendance_records, public.grades, public.journals, public.finances
from anon;
revoke all on public.public_shares from anon, authenticated;
grant select (id, class_id, student_id, scopes, expires_at, revoked_at, created_at) on public.public_shares to authenticated;
grant update (revoked_at) on public.public_shares to authenticated;
