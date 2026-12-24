# FGC Combo Lab

Open-source, browser-based fighting game combo trial and muscle-memory trainer. Drill bread-and-butter routes, motion inputs, listed moves, and cancel timing on a Hitbox, leverless controller, arcade fightstick, gamepad, or keyboard.

The trainer is local-first. Progress stays in `localStorage` unless you plug in optional Supabase accounts for cloud sync and global leaderboards.

## Supported games

- Street Fighter 6
- Tekken 8
- Guilty Gear Strive
- Fatal Fury: City of the Wolves
- 2XKO
- BlazBlue: Central Fiction
- Melty Blood: Type Lumina
- Dragon Ball FighterZ
- Ultimate Marvel vs. Capcom 3
- Ultra Street Fighter IV
- Mortal Kombat 1
- MARVEL Tōkon: Fighting Souls

Each game has its full playable roster, notation, button layout, wiki-backed move lists, and starter-to-advanced trials.

## Practice Mode

The trainer is a Practice Mode without the game engine: you still perform the real inputs, and the HUD reports timing, listed frame data, and diagnostics. The default training view is a full-viewport stage: the canvas sits behind translucent overlays for health bars, input history, the virtual pad, the combo rail, and the SF6 frame meter. When you drill a listed move, a toggleable archetype pill on the stage shows the universal pose mapping for that wiki entry. Primary navigation is four tabs — **Train**, **Moves / Frame Data**, **Custom Lab**, and **Profile** — with Train sub-modes for Trials, Moves, Motion, Rehearsal, Legendary, and Boss Rush.

### Display Settings

Open **Display** on the trainer page to toggle every HUD element independently. Choices persist in `localStorage`. **Reset Defaults** restores the compact Practice Mode layout, with the Move List closed until you open it.

- **Training Dummy Stage** — HTML5 canvas training view with original mannequin silhouettes, hit/block confirms, and P1/P2 mirroring
- **Coach Mascot** — optional corner badge / trial-clear stamp, on by default, stored in `localStorage`, and hidden in Stealth Mode
- **Frame Meter** — SF6-style cell meter: Startup (green, `S-1` cells), Active (SF6 red from frame `S`), Recovery (blue), and opponent stun, plus **On Hit** / **On Block** advantage pills. Missing wiki fields stay hatched or `—`. Unknown Tekken 8 active frames render as a hatched `?`. Derived BBCF/DBFZ On Hit values are marked `derived`.
- **Attack & Frame Data Strip** — move name, notation, guard level, startup, active, recovery, on-hit, on-block, damage, and cancel properties
- **Input History** — 60 Hz scrolling feed with frame hold counts
- **Virtual Controller / Hitbox** — live directions and buttons
- **Cancel & Link Timing Bar**
- **Step-by-Step Coaching Hints / Diagnostics**
- **Move List Panel**
- **Audio / Metronome**
- **Controller & Input Config** — per-game docked binds stay intact and can be hidden

Stealth Mode (`F2` or `\`) keeps the same tools with neutral labels and a muted studio layout.

### Interactive Move List

Every character has a searchable, categorized Move List: Normals, Unique / Command Normals, Specials, Supers / Rage / Overdrives, and Throws. Click any move to drill it on the 60 Hz input engine. The Frame Meter and Attack & Frame Data Strip then show that move's listed frame data. Missing wiki fields render as `—`.

Combo Trials, Motion Lab, and the Custom Combo Builder stay available beside move drilling.

### Rehearsed Performance BnB Tracks

Each game has a **Top 10 Characters — Rehearsed Performance (BnB) Track**. These are tournament-practical bread-and-butter routes built from the wiki-synced move lists. Every BnB trial has a Rehearsal Rep Tracker: consecutive clean clears toward a `5` rep target, personal best streak, and lifetime clean-clear consistency.

### Legendary Trials

**Legendary** lists iconic high-execution routes across all twelve games. Each trial shows a difficulty tier (`Master`, `Legendary`, or `Godlike`), an origin / pro-tech note, and a **Watch Reference on YouTube** button that opens a targeted search for that combo.

### Boss Rush

**Boss Rush** is in the top navigation.

- **Daily Boss Rush** uses a `YYYY-MM-DD` seed so every player gets the same daily gauntlet.
- **Per-game** rushes run that game's BnB Rehearsal Rush or Legendary Boss Rush.
- **Cross-Game Ultimate Boss Rush** runs all twelve games back to back.
- **Custom Challenge Run Builder** lets you pick trials, set Standard / Sudden Death / Max Attempts, and share a `?challenge=` link.

The live gauntlet HUD shows stage progress, a speedrun stopwatch, attempts, and clean-clear consistency. Leaderboards rank **Time to 1st Completion** and **Consistency / Clean Clear %**. Entries store a player tag, controller badge, date, and a **SOCD Verified** integrity badge, and **Copy Run Receipt** copies a shareable summary. Storage sits behind a `LeaderboardAdapter`. Local runs stay on the machine; `SupabaseLeaderboardAdapter` publishes signed-in runs when cloud keys are configured.

### Two-star execution grading

Every move drill and combo trial grades a successful clear as **★ Clear** or **★★ Frame-Clean Perfect**.

- **★ Clear** — the required inputs landed inside the clear window, even with extra buttons, loose cancel timing, or a buffered charge.
- **★★ Frame-Clean** — zero extra inputs, tight cancel/link timing, clean charge hold, and clean SOCD.

After a clear, the trainer shows the badge and a short diagnostic such as `★ Clear · 2 extra inputs` or `★★ Frame-Clean · 0 extra inputs, tight cancel`. Each move and trial tracks attempts, clears, perfect clears, best streak, and last clear time, then shows **Consistency %** (`clears / attempts`) and **Perfect %** (`perfectClears / clears`).

### Move-Dex

**Move-Dex** is the master checklist across all 12 games. Game cards show `★ Cleared / Total` and `★★ Frame-Clean / Total`. Drill into a character for every listed move plus BnBs and Legendary trials, with category and status filters and **Drill Now**.

### Stats / Profile

**Stats** splits the same telemetry into **Ability** (Frame-Clean rate, Legendary / Godlike clears, fastest Boss Rush, clean-input precision) and **Hard Work** (lifetime reps, Move-Dex completion, Daily streak, characters at 100% ★ Clear). Filter by game, character, category, and controller, then **Copy Flex Card** or export / import a JSON backup.

## Accounts, cloud sync, and global leaderboards

Use **Account** to edit a local player tag and controller badge. When Supabase is configured, the same modal offers Google, GitHub, Discord, and email magic-link sign-in. On sign-in, local Move-Dex progress merges into Postgres.

1. Create a Supabase project.
2. Enable Google, GitHub, and Discord under Authentication → Providers, and keep Email magic links on.
3. Run `supabase/migrations/001_accounts_movedex_leaderboards.sql` in the SQL editor.
4. Run `supabase/migrations/003_pro_lab_profiles_tournaments_badges.sql`.
5. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
6. Restart `npm run dev`.

If those env vars are empty, the app stays fully offline. The Account modal tells players that progress is saved locally and that cloud accounts are coming soon.

Apply `supabase/migrations/002_hardening.sql` after `001`, then deploy `supabase/functions/submit-boss-rush-run`. Direct client inserts into `boss_rush_runs` are revoked so authenticated runs go through that function.

### Pro Lab training upgrades

The trainer HUD adds compact, toggleable Pro Lab tools. Stealth Mode keeps every new control neutral and mutes the rhythm track.

- **P1 / P2** mirrors horizontal directions in the evaluator and notation hints. Rehearsal can **Alternate Sides** after each clean rep and tracks P1 / P2 streaks separately.
- Missed cancel/link windows show an exact signed delta such as `-2f early` or `+3f late`.
- **Play Rhythm** runs a 3-beat count-in, then clicks on the active combo's step timing.
- **50% / 75% / 100%** practice speed widens cancel, link, and charge windows. Non-100% runs are badged `Practice Speed` and never award `★★ JUST FRAME` or submit Boss Rush leaderboard times.
- **Hit-Confirm Drill** flashes HIT or BLOCK on the starter. Finish the combo on HIT; stop safely on BLOCK or the trainer flags `Punished on Block!`.
- The Custom Combo Builder accepts numpad routes such as `2MK > DR > 5HP > 236MK`, saves Public or Private, and copies a `?combo=` share link.

### Public profiles, tournaments, and kudos

Open **Profile**, a Stats/Account link, a leaderboard handle, or `?profile=<handle>`. Profiles show the controller badge, Move-Dex mastery tier, Ability vs Hard Work highlights, public custom combos with **Drill This Combo**, and tournament history. Tournament links must be `https://`. Profiles and combos have **no public comments**.

Players can send curated positive badges (**GGs**, **Lab Monster**, **Clean Execution**, **Optimal Tech**, **Helpful Coach**, **Tournament Grinder**, **Clutch**, **Respect**). Only badge icons and counts are public. An optional private coaching note (max 240 characters) stays in the recipient's Inbox, with **Hide Note** and **Mute Sender**. Apply `supabase/migrations/003_pro_lab_profiles_tournaments_badges.sql` after `002`. Offline mode keeps a local demo for your profile, tournament logs, and sending/receiving badges.

### Step 2.5 Lab Basics

Training Mode includes clickable frame-data explanations and a **Lab Basics** drawer covering turns, startup/recovery, links vs cancels, footsies, hit confirms, and links to Infil's glossary plus the community wikis.

## Data sync

Roster, move-list, and frame data are fetched from public community sources. The sync script never invents frame numbers.

```bash
npm run sync-data
```

That writes lazy-loaded files under `public/data/<game>/roster.json` and `public/data/<game>/<character>.json`.

| Game | Source |
| --- | --- |
| Street Fighter 6 | SuperCombo Wiki MediaWiki Cargo (`SF6_FrameData`, `SF6_CharacterData`) |
| Guilty Gear Strive | Dustloop Wiki MediaWiki Cargo (`MoveData_GGST`, `ggstCharacters`) |
| Tekken 8 | TekkenDocs public roster API + Wavu Wiki MediaWiki Cargo (`Move`) |
| Fatal Fury: City of the Wolves | SuperCombo has no CotW cargo tables and links out to Dream Cancel; sync reads Dream Cancel Wiki Cargo (`MoveData_COTW`) |
| 2XKO | 2XKO Wiki champion pages (`MoveInfo` templates) |
| BlazBlue: Central Fiction | Dustloop Wiki MediaWiki Cargo (`MoveData_BBCF`, `bbcfCharacters`) |
| Melty Blood: Type Lumina | Mizuumi Wiki MediaWiki Cargo (`MBTL_MoveData`) |
| Dragon Ball FighterZ | Dustloop Wiki MediaWiki Cargo (`MoveData_DBFZ`, `dbfzCharacters`) |
| Ultimate Marvel vs. Capcom 3 | SuperCombo Wiki character `MoveData` / `AttackData-UMVC3` templates, with `UMVC3_FrameData` cargo fallback |
| Ultra Street Fighter IV | SuperCombo Wiki character frame-data tables (`USFIVFrameDataRow`) |
| Mortal Kombat 1 | SuperCombo Wiki MediaWiki Cargo (`MK1_FrameData`, `MK1_CharacterData`) |
| MARVEL Tōkon: Fighting Souls | Dustloop Wiki MediaWiki Cargo (`MoveData_MTFS`, `mtfsCharacters`) |

If a field is missing on the wiki, the JSON stores `null` and the UI shows `—`. `public/data/coverage.json` records character counts, move counts, and how many moves have real frame data.

## Features

- **60 Hz input engine** with real SOCD cleaning: CPT Neutral (`L+R=N`, `U+D=N`), Up Priority (`U+D=U`), and Last Input Wins. Simulation ticks on a locked `1/60s` accumulator, so 90 Hz and 120 Hz displays still advance exactly 60 integer frames per second. The training canvas is a presentation puppet and never grades inputs.
- **Offline-first PWA.** After the first visit, the app shell and wiki roster JSON stay available offline. The service worker and manifest respect the GitHub Pages subpath `/fgc-combo-lab/`.
- **Controller & Input Config** on the trainer page. Click any direction, attack, or macro, then press a key or a Gamepad API button, D-pad direction, or stick axis. Keyboard and fightstick/leverless binds are saved separately for each game.
- **Presets as starting points:** Hitbox + Numpad, WASD + Numpad, Home Row, and Standard Fightstick/Pad. Customize any bind afterward.
- **Motion Lab** for quarter-circles, dragon punches, charges, just-frames, and 2XKO directional specials, with 10-rep streaks.
- **Custom Combo Builder** for your own routes, saved in the browser.
- **Charge and cancel diagnostics** with frame counts, cancel windows, and input history.
- **Rehearsal**, **Legendary**, and **Boss Rush** tracks with local leaderboards and shareable challenge links.
- **Stealth Mode** (`F2` or `\`) switches the page to a muted input-diagnostics view.

Default Hitbox directions are `A` left, `S` down, `D` right, and `Space` up. USB and Bluetooth controllers show up through the Web Gamepad API, and the device bar reports the connected controller plus live presses.

## Quick start

```bash
npm install
npm run sync-data
npm run dev
npm run build
```

`npm run dev` starts the local trainer. `npm run build` typechecks the project and writes a production build. `npm run sync-data` refreshes wiki-backed roster files.

GitHub Pages serves the production build from `https://chippa88.github.io/fgc-combo-lab/`. Pushes to `main` run `.github/workflows/deploy-pages.yml`, which builds with `VITE_BASE_PATH=/fgc-combo-lab/` so roster JSON, the favicon, and share links stay under that subpath. In the repository settings, set Pages to deploy from GitHub Actions.

Progress, settings, display toggles, keybinds, Move-Dex mastery, and custom trials stay in `localStorage` unless cloud sync is configured. Confirm audio is muted by default.

```bash
npm test
```
