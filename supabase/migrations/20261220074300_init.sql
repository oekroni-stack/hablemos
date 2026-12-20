-- Initial schema: learning content (read-only for everyone) and learner data (RLS per user).
-- See docs/SPEC.md, "מודל נתונים".

-- ─────────────────────────────────────────────────────────────
-- Content (written by the seed script with the service role)
-- ─────────────────────────────────────────────────────────────

create table public.units (
  id text primary key,            -- 'a1-04'
  level text not null check (level in ('A1','A2','B1','B2','C1')),
  position int not null,
  title_he text not null,
  title_es text not null,
  can_do_he text not null,        -- מה הלומד יודע לעשות בסוף
  grammar_tags text[] not null default '{}'
);

create table public.lessons (
  id text primary key,            -- 'a1-04-l2'
  unit_id text not null references public.units(id) on delete cascade,
  position int not null,
  kind text not null check (kind in ('lesson','unit_test','speaking_task')),
  title_he text not null,
  content jsonb not null          -- קלט, הסבר דקדוק, רשימת exercise ids
);

create table public.exercises (
  id text primary key,
  lesson_id text not null references public.lessons(id) on delete cascade,
  type text not null,             -- flashcard, cloze, repeat_after, roleplay...
  payload jsonb not null,         -- prompt, options, answers[], audio_url, hints
  skill text not null check (skill in ('listening','speaking','reading','writing','grammar','vocab')),
  error_tags text[] not null default '{}'
);

create table public.lexemes (
  id text primary key,
  es text not null,
  he text not null,
  pos text,                       -- noun, verb, adj...
  gender text check (gender in ('m','f')),
  variant text not null default 'neutral_latam'
    check (variant in ('neutral_latam','spain','rioplatense')),
  example_es text,
  example_he text,
  audio_url text,
  frequency_rank int,
  unit_id text references public.units(id) on delete set null
);

create index lessons_unit_idx on public.lessons (unit_id, position);
create index exercises_lesson_idx on public.exercises (lesson_id);
create index lexemes_unit_idx on public.lexemes (unit_id);

-- ─────────────────────────────────────────────────────────────
-- Learner data (every row belongs to one user)
-- ─────────────────────────────────────────────────────────────

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  variant text not null default 'neutral_latam'
    check (variant in ('neutral_latam','spain','rioplatense')),
  daily_goal_minutes int not null default 15 check (daily_goal_minutes in (5, 15, 30)),
  goal text check (goal in ('travel','work','family','culture')),
  current_unit_id text references public.units(id),
  estimated_level text check (estimated_level in ('A1','A2','B1','B2','C1')),
  reminder_time time,
  timezone text not null default 'Asia/Jerusalem',  -- streak days are counted in this zone
  created_at timestamptz not null default now()
);

create table public.unit_progress (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  unit_id text not null references public.units(id) on delete cascade,
  status text not null check (status in ('locked','open','completed','skipped')),
  best_test_score numeric check (best_test_score between 0 and 1),
  completed_at timestamptz,
  primary key (user_id, unit_id)
);

create table public.exercise_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  exercise_id text not null references public.exercises(id) on delete cascade,
  score numeric not null check (score between 0 and 1),
  answer jsonb,
  error_tags text[] not null default '{}',
  pronunciation jsonb,             -- ציונים לכל מילה, אם רלוונטי
  duration_ms int,
  created_at timestamptz not null default now()
);

create table public.srs_cards (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item_type text not null check (item_type in ('lexeme','phrase','grammar')),
  item_id text not null,
  due timestamptz not null,
  stability numeric,
  difficulty numeric,
  reps int not null default 0,
  lapses int not null default 0,
  state text check (state in ('new','learning','review','relearning')),
  last_review timestamptz,
  primary key (user_id, item_type, item_id)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  scenario_id text,
  level text,
  summary jsonb,                  -- טעויות חוזרות, מילים חדשות
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create table public.conversation_turns (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  text_es text not null,
  correction jsonb,               -- הצעה טבעית יותר + error_tags
  audio_seconds numeric,
  created_at timestamptz not null default now()
);

create table public.daily_activity (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day date not null,              -- local day in profiles.timezone
  minutes numeric not null default 0,
  xp int not null default 0,
  speaking_seconds int not null default 0,
  goal_met boolean not null default false,
  primary key (user_id, day)
);

create table public.placement_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  estimated_level text,
  start_unit_id text references public.units(id),
  details jsonb,
  created_at timestamptz not null default now()
);

create table public.user_achievements (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  achievement_id text not null,   -- מוגדר בקוד
  earned_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('chat','grade','tts','stt')),
  units numeric not null,         -- טוקנים או שניות
  created_at timestamptz not null default now()
);

create index exercise_attempts_user_idx on public.exercise_attempts (user_id, created_at desc);
create index srs_cards_due_idx on public.srs_cards (user_id, due);
create index conversations_user_idx on public.conversations (user_id, started_at desc);
create index conversation_turns_conv_idx on public.conversation_turns (conversation_id, created_at);
create index placement_results_user_idx on public.placement_results (user_id, created_at desc);
create index ai_usage_user_idx on public.ai_usage (user_id, created_at desc);

-- ─────────────────────────────────────────────────────────────
-- Row Level Security
-- ─────────────────────────────────────────────────────────────

-- Content: anyone may read, nobody may write through the API (the seed script uses the service role).
alter table public.units enable row level security;
alter table public.lessons enable row level security;
alter table public.exercises enable row level security;
alter table public.lexemes enable row level security;

create policy "content is readable" on public.units for select to anon, authenticated using (true);
create policy "content is readable" on public.lessons for select to anon, authenticated using (true);
create policy "content is readable" on public.exercises for select to anon, authenticated using (true);
create policy "content is readable" on public.lexemes for select to anon, authenticated using (true);

-- Learner tables: each user reads and writes only their own rows.
alter table public.profiles enable row level security;
alter table public.unit_progress enable row level security;
alter table public.exercise_attempts enable row level security;
alter table public.srs_cards enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_turns enable row level security;
alter table public.daily_activity enable row level security;
alter table public.placement_results enable row level security;
alter table public.user_achievements enable row level security;
alter table public.ai_usage enable row level security;

create policy "own rows" on public.profiles for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.unit_progress for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.exercise_attempts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.srs_cards for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.conversations for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.daily_activity for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.placement_results for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.user_achievements for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Turns have no user_id of their own: access follows the parent conversation.
create policy "own conversation turns" on public.conversation_turns for all to authenticated
  using (exists (
    select 1 from public.conversations c
    where c.id = conversation_id and c.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.conversations c
    where c.id = conversation_id and c.user_id = (select auth.uid())
  ));

-- AI usage drives the daily quota, so users may only read it. Edge Functions write it with the service role.
create policy "read own usage" on public.ai_usage for select to authenticated
  using (user_id = (select auth.uid()));

-- ─────────────────────────────────────────────────────────────
-- Create a profile for every new user
-- ─────────────────────────────────────────────────────────────

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
