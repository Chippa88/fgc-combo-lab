# FGC Combo Lab

Browser-based fighting game combo trial and bread-and-butter input trainer. Drill motion inputs, directional specials, charge timing, cancel windows, jump-cancels, and step-by-step trials on keyboard or controller at a fixed 60 Hz frame loop.

## Games

- Street Fighter 6
- Tekken 8
- Guilty Gear Strive
- Fatal Fury: City of the Wolves
- 2XKO

## Modes

- Combo Trials and BnB drills
- Motion Lab (motions, directional specials, dash, jump-cancel, supers, 10x streaks)
- Custom trial builder (saved in the browser)

## Controls

Open **Controller & Input Config** on the trainer page to remap every direction, attack, and macro. Click an action, then press a key or a controller button, D-pad direction, or stick axis. Esc cancels. Each game stores its own keyboard and gamepad binds in `localStorage`.

Presets are starting points only: Hitbox + Numpad, WASD + Numpad, Home Row, and Standard Fightstick/Pad. After applying one, customize any bind. Default Hitbox directions are `A` left, `S` down, `D` right, and `Space` up, with numpad attacks. USB and Bluetooth controllers are detected through the Web Gamepad API, and the device bar shows the connected controller plus live presses.

2XKO uses `L` `M` `H` `S1` `S2` `T`, plus Dash and Parry. Hitbox + Numpad maps `L/M/H` to Numpad `2/5/8` and `S1/S2/T` to `3/6/9`. Home Row maps `L/M/H` to `J/K/L` and `S1/S2/T` to `U/I/O`.

Stealth Mode (`F2` or `\`) switches the page to a muted input-diagnostics view.

## Scripts

```bash
npm install
npm run dev
npm run build
```

Progress, settings, keybinds, and custom trials stay in `localStorage`. Audio is muted by default.
