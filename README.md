# FGC Combo Lab

Open-source, browser-based fighting game combo trial and muscle-memory trainer. Drill bread-and-butter routes, motion inputs, listed moves, and cancel timing on a Hitbox, leverless controller, arcade fightstick, gamepad, or keyboard.

Everything runs locally in the browser. There is no account, and progress stays on your machine.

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

The trainer is a Practice Mode without the game engine: you still perform the real inputs, and the HUD reports timing, listed frame data, and diagnostics.

### Display Settings

Open **Display** on the trainer page to toggle every HUD element independently. Choices persist in `localStorage`. **Reset Defaults** restores the full Practice Mode layout.

- **Frame Meter** — color-coded bar for Startup (green), Active (red), and Recovery (blue), plus On-Hit / On-Block advantage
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

The live gauntlet HUD shows stage progress, a speedrun stopwatch, attempts, and clean-clear consistency. Local leaderboards rank **Time to 1st Completion** and **Consistency / Clean Clear %**. Entries store a player tag, controller badge, and date, and **Copy Run Receipt** copies a shareable summary. Storage sits behind a `LeaderboardAdapter` so a later global backend can replace `localStorage` without rewriting the UI.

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

- **60 Hz input engine** with real SOCD cleaning: CPT Neutral (`L+R=N`, `U+D=N`), Up Priority (`U+D=U`), and Last Input Wins.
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

Progress, settings, display toggles, keybinds, and custom trials stay in `localStorage`. Confirm audio is muted by default.
