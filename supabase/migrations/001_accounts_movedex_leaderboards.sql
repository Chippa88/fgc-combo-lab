-- FGC Combo Lab: accounts, Move-Dex mastery, and global Boss Rush leaderboards.
-- Apply in the Supabase SQL editor or with the Supabase CLI.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle text not null default 'PLAYER',
  avatar_url text,
  controller_badge text not null default 'Hitbox',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.move_mastery (
  user_id uuid not null references auth.users (id) on delete cascade,
  game_id text not null,
  character_id text not null,
  entry_id text not null,
  entry_type text not null check (entry_type in ('move', 'bnb', 'legendary', 'trial')),
  attempts integer not null default 0 check (attempts >= 0),
  clears integer not null default 0 check (clears >= 0),
  perfect_clears integer not null default 0 check (perfect_clears >= 0),
  best_streak integer not null default 0 check (best_streak >= 0),
  controller_type text not null default 'Hitbox',
  updated_at timestamptz not null default now(),
  primary key (user_id, game_id, character_id, entry_id, entry_type)
);

create table if not exists public.boss_rush_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  handle text not null,
  gauntlet_id text not null,
  run_date date not null default current_date,
  completion_ms integer not null check (completion_ms >= 0),
  consistency_pct integer not null check (consistency_pct >= 0 and consistency_pct <= 100),
  perfect_pct integer not null default 0 check (perfect_pct >= 0 and perfect_pct <= 100),
  attempts integer not null default 0 check (attempts >= 0),
  controller_type text not null default 'Hitbox',
  socd_mode text not null default 'neutral',
  integrity_verified boolean not null default false,
  integrity_summary text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists move_mastery_user_game_idx
  on public.move_mastery (user_id, game_id, character_id);

create index if not exists boss_rush_runs_board_time_idx
  on public.boss_rush_runs (gauntlet_id, completion_ms, created_at);

create index if not exists boss_rush_runs_board_consistency_idx
  on public.boss_rush_runs (gauntlet_id, consistency_pct desc, created_at);

grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;

grant select, insert, update on public.move_mastery to authenticated;

grant select on public.boss_rush_runs to anon, authenticated;
grant insert on public.boss_rush_runs to authenticated;

alter table public.profiles enable row level security;
alter table public.move_mastery enable row level security;
alter table public.boss_rush_runs enable row level security;

create policy "Public profiles are readable"
  on public.profiles
  for select
  to anon, authenticated
  using (true);

create policy "Users insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Users update their own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Users read their own mastery"
  on public.move_mastery
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users insert their own mastery"
  on public.move_mastery
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users update their own mastery"
  on public.move_mastery
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Boss Rush runs are publicly readable"
  on public.boss_rush_runs
  for select
  to anon, authenticated
  using (true);

create policy "Users insert their own Boss Rush runs"
  on public.boss_rush_runs
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);
