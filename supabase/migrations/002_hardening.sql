-- Hardening for Move-Dex mastery and Boss Rush submissions.
-- Apply after 001_accounts_movedex_leaderboards.sql.

alter table public.profiles
  drop constraint if exists profiles_handle_format;

alter table public.profiles
  add constraint profiles_handle_format
  check (char_length(handle) between 1 and 24 and handle ~ '^[A-Za-z0-9 _.-]+$');

alter table public.move_mastery
  drop constraint if exists move_mastery_clear_bounds;

alter table public.move_mastery
  add constraint move_mastery_clear_bounds
  check (clears <= attempts and perfect_clears <= clears);

alter table public.boss_rush_runs
  drop constraint if exists boss_rush_runs_completion_floor;

alter table public.boss_rush_runs
  add constraint boss_rush_runs_completion_floor
  check (completion_ms >= 500);

alter table public.boss_rush_runs
  drop constraint if exists boss_rush_runs_handle_format;

alter table public.boss_rush_runs
  add constraint boss_rush_runs_handle_format
  check (char_length(handle) between 1 and 24 and handle ~ '^[A-Za-z0-9 _.-]+$');

create index if not exists boss_rush_runs_user_id_idx
  on public.boss_rush_runs (user_id, created_at desc);

-- Client INSERT is revoked so authenticated submissions go through
-- supabase/functions/submit-boss-rush-run, which re-validates the payload.
revoke insert on public.boss_rush_runs from authenticated;

drop policy if exists "Users insert their own Boss Rush runs" on public.boss_rush_runs;
