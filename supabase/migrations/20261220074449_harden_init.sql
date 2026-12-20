-- Fixes from the Supabase advisor after the first migration.

-- handle_new_user runs only from the auth.users trigger. It must not be callable through /rest/v1/rpc.
-- (Trigger execution does not check EXECUTE, so the trigger keeps working.)
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Indexes for foreign keys the advisor found uncovered.
create index exercise_attempts_exercise_idx on public.exercise_attempts (exercise_id);
create index placement_results_start_unit_idx on public.placement_results (start_unit_id);
create index profiles_current_unit_idx on public.profiles (current_unit_id);
create index unit_progress_unit_idx on public.unit_progress (unit_id);
