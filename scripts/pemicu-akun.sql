drop trigger if exists sadira_on_auth_user_created on auth.users;
create trigger sadira_on_auth_user_created after insert on auth.users for each row execute function sadira.handle_new_user();
drop trigger if exists edu_setuju_sekolah on auth.users;
create trigger edu_setuju_sekolah after insert or update of email, email_confirmed_at on auth.users for each row execute function edu.setuju_sekolah();
drop trigger if exists edu_ev_signup on auth.users;
create trigger edu_ev_signup after insert on auth.users for each row execute function edu.ev_signup();
drop trigger if exists edu_tolak_email_blokir on auth.users;
create trigger edu_tolak_email_blokir before insert or update of email on auth.users for each row execute function edu.tolak_email_blokir();
drop trigger if exists edu_email_tunggal on auth.users;
do $$ begin
  if to_regprocedure('edu.email_tunggal()') is not null then
    create trigger edu_email_tunggal after insert or update of email, email_confirmed_at on auth.users for each row execute function edu.email_tunggal();
  end if;
end $$;
