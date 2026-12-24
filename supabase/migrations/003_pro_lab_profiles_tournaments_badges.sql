-- Pro Lab custom combos, public tournament history, and positive-only kudos badges.
-- Apply after 001_accounts_movedex_leaderboards.sql and 002_hardening.sql.
-- Public kudos reads go through kudos_public_counts, which never exposes private_note.

create table if not exists public.custom_combos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  game_id text not null,
  character_id text not null,
  name text not null,
  notation text not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint custom_combos_name_len check (char_length(name) between 1 and 48),
  constraint custom_combos_notation_len check (char_length(notation) between 1 and 240)
);

create table if not exists public.tournament_results (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  event_name text not null,
  game_id text not null,
  placement text not null,
  event_date date not null,
  url text,
  created_at timestamptz not null default now(),
  constraint tournament_results_event_len check (char_length(event_name) between 1 and 80),
  constraint tournament_results_placement_len check (char_length(placement) between 1 and 32),
  constraint tournament_results_https_url check (
    url is null or url = '' or url ~ '^https://'
  )
);

create table if not exists public.kudos_badges (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users (id) on delete cascade,
  recipient_id uuid not null references auth.users (id) on delete cascade,
  target_kind text not null check (target_kind in ('profile', 'combo')),
  target_id text not null,
  badge_type text not null check (
    badge_type in (
      'ggs',
      'lab-monster',
      'clean-execution',
      'optimal-tech',
      'helpful-coach',
      'tournament-grinder',
      'clutch',
      'respect'
    )
  ),
  private_note text,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  constraint kudos_badges_note_len check (private_note is null or char_length(private_note) <= 240),
  constraint kudos_badges_no_self check (sender_id <> recipient_id)
);

create table if not exists public.muted_senders (
  recipient_id uuid not null references auth.users (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (recipient_id, sender_id),
  constraint muted_senders_no_self check (recipient_id <> sender_id)
);

create table if not exists public.kudos_public_counts (
  recipient_id uuid not null references auth.users (id) on delete cascade,
  target_kind text not null,
  target_id text not null,
  badge_type text not null,
  badge_count integer not null default 0 check (badge_count >= 0),
  primary key (recipient_id, target_kind, target_id, badge_type)
);

create index if not exists custom_combos_owner_idx
  on public.custom_combos (owner_id, created_at desc);
create index if not exists custom_combos_public_idx
  on public.custom_combos (is_public, game_id, character_id)
  where is_public = true;
create index if not exists tournament_results_owner_idx
  on public.tournament_results (owner_id, event_date desc);
create index if not exists kudos_badges_recipient_idx
  on public.kudos_badges (recipient_id, created_at desc);
create index if not exists kudos_badges_target_idx
  on public.kudos_badges (recipient_id, target_kind, target_id);
create index if not exists muted_senders_recipient_idx
  on public.muted_senders (recipient_id);

create or replace function public.bump_kudos_public_counts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.kudos_public_counts (recipient_id, target_kind, target_id, badge_type, badge_count)
  values (new.recipient_id, new.target_kind, new.target_id, new.badge_type, 1)
  on conflict (recipient_id, target_kind, target_id, badge_type)
  do update set badge_count = public.kudos_public_counts.badge_count + 1;
  insert into public.kudos_public_counts (recipient_id, target_kind, target_id, badge_type, badge_count)
  values (new.recipient_id, 'profile', new.recipient_id::text, new.badge_type, 1)
  on conflict (recipient_id, target_kind, target_id, badge_type)
  do update set badge_count = public.kudos_public_counts.badge_count + 1;
  return new;
end;
$$;

drop trigger if exists kudos_badges_count_ai on public.kudos_badges;
create trigger kudos_badges_count_ai
after insert on public.kudos_badges
for each row execute function public.bump_kudos_public_counts();

alter table public.custom_combos enable row level security;
alter table public.tournament_results enable row level security;
alter table public.kudos_badges enable row level security;
alter table public.muted_senders enable row level security;
alter table public.kudos_public_counts enable row level security;

grant select on public.custom_combos to anon, authenticated;
grant insert, update, delete on public.custom_combos to authenticated;

grant select on public.tournament_results to anon, authenticated;
grant insert, update, delete on public.tournament_results to authenticated;

grant select, insert, update on public.kudos_badges to authenticated;
grant select, insert, delete on public.muted_senders to authenticated;
grant select on public.kudos_public_counts to anon, authenticated;

create policy "Public custom combos are readable"
  on public.custom_combos
  for select
  to anon, authenticated
  using (is_public = true or (select auth.uid()) = owner_id);

create policy "Owners insert their custom combos"
  on public.custom_combos
  for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners update their custom combos"
  on public.custom_combos
  for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owners delete their custom combos"
  on public.custom_combos
  for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Tournament results are publicly readable"
  on public.tournament_results
  for select
  to anon, authenticated
  using (true);

create policy "Owners insert tournament results"
  on public.tournament_results
  for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners update tournament results"
  on public.tournament_results
  for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owners delete tournament results"
  on public.tournament_results
  for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Recipients read their kudos rows"
  on public.kudos_badges
  for select
  to authenticated
  using ((select auth.uid()) = recipient_id);

create policy "Authenticated players send curated kudos"
  on public.kudos_badges
  for insert
  to authenticated
  with check ((select auth.uid()) = sender_id);

create policy "Recipients hide their private notes"
  on public.kudos_badges
  for update
  to authenticated
  using ((select auth.uid()) = recipient_id)
  with check ((select auth.uid()) = recipient_id);

create policy "Recipients manage muted senders"
  on public.muted_senders
  for select
  to authenticated
  using ((select auth.uid()) = recipient_id);

create policy "Recipients mute senders"
  on public.muted_senders
  for insert
  to authenticated
  with check ((select auth.uid()) = recipient_id);

create policy "Recipients unmute senders"
  on public.muted_senders
  for delete
  to authenticated
  using ((select auth.uid()) = recipient_id);

create policy "Public kudos counts are readable"
  on public.kudos_public_counts
  for select
  to anon, authenticated
  using (true);

revoke all on function public.bump_kudos_public_counts() from public;
revoke insert, update, delete on public.kudos_public_counts from anon, authenticated;
