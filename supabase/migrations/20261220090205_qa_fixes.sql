-- Fixes from the manual QA run (QA_PLAN.md): PERM-12, DATA-04, IN-08.

-- PERM-12: this project does not grant table privileges to the API roles on its own,
-- so without these every request from the app fails with "permission denied".
-- Grant exactly what the app needs; RLS then limits each user to their own rows.
grant select on public.units, public.lessons, public.exercises, public.lexemes to anon, authenticated;

grant select, insert, update, delete on
  public.unit_progress, public.exercise_attempts, public.srs_cards,
  public.conversations, public.conversation_turns, public.daily_activity,
  public.placement_results, public.user_achievements
  to authenticated;

-- ai_usage feeds the daily AI quota: users may read it, only Edge Functions (service_role) write it.
grant select on public.ai_usage to authenticated;

-- DATA-04: the signup trigger creates the profile and it goes away only with the user,
-- so clients may read and update it but never insert or delete it.
grant select, update on public.profiles to authenticated;

drop policy "own rows" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated
  using (user_id = (select auth.uid()));
create policy "update own profile" on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- The seed script and Edge Functions use service_role (it bypasses RLS but still needs privileges).
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- IN-08: the streak is counted in profiles.timezone, so it must be a real IANA zone name.
create function public.check_timezone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'unknown time zone: %', new.timezone using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_timezone() from public, anon, authenticated;

create trigger profiles_check_timezone
  before insert or update of timezone on public.profiles
  for each row execute function public.check_timezone();
