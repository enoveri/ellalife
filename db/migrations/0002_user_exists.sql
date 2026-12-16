-- The app role (ella_app) cannot read neon_auth. Reminders need to skip user ids
-- whose account was deleted (reminder_log has a foreign key to neon_auth."user"),
-- so expose just that check, like the other security-definer helpers in ella.
create or replace function ella.user_exists(uid uuid) returns boolean
  language sql stable security definer set search_path to 'pg_catalog' as $$
  select exists (select 1 from neon_auth."user" u where u.id = uid)
$$;
revoke all on function ella.user_exists(uuid) from public;
grant execute on function ella.user_exists(uuid) to ella_app;
