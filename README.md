# FGC Combo Lab

Open-source, browser-based fighting game combo trial and muscle-memory trainer. Drill bread-and-butter routes, motion inputs, and cancel timing on a Hitbox, leverless controller, arcade fightstick, gamepad, or keyboard.

Everything runs locally in the browser. There is no account, and progress stays on your machine.

## Supported games

- Street Fighter 6
- Tekken 8
- Guilty Gear Strive
- Fatal Fury: City of the Wolves
- 2XKO

Each game has its own roster, notation, button layout, and starter-to-advanced trials.

## Features

- **60 Hz input engine** with real SOCD cleaning: CPT Neutral (`L+R=N`, `U+D=N`), Up Priority (`U+D=U`), and Last Input Wins.
- **Controller & Input Config** on the trainer page. Click any direction, attack, or macro, then press a key or a Gamepad API button, D-pad direction, or stick axis. Keyboard and fightstick/leverless binds are saved separately for each game.
- **Presets as starting points:** Hitbox + Numpad, WASD + Numpad, Home Row, and Standard Fightstick/Pad. Customize any bind afterward.
- **Motion Lab** for quarter-circles, dragon punches, charges, just-frames, and 2XKO directional specials, with 10-rep streaks.
- **Custom Combo Builder** for your own routes, saved in the browser.
- **Charge and cancel diagnostics** with frame counts, cancel windows, and input history.
- **Stealth Mode** (`F2` or `\`) switches the page to a muted input-diagnostics view.

Default Hitbox directions are `A` left, `S` down, `D` right, and `Space` up. USB and Bluetooth controllers show up through the Web Gamepad API, and the device bar reports the connected controller plus live presses.

## Quick start

```bash
npm install
npm run dev
npm run build
```

`npm run dev` starts the local trainer. `npm run build` typechecks the project and writes a production build.

Progress, settings, keybinds, and custom trials stay in `localStorage`. Confirm audio is muted by default.
