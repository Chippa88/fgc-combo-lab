# Combo Trial Trainer

Browser-based fighting game combo trial and bread-and-butter input trainer. Drill motion inputs, charge timing, cancel windows, and step-by-step trials on keyboard or controller at a fixed 60 Hz frame loop.

## Games

- Street Fighter 6
- Tekken 8
- Guilty Gear Strive
- Fatal Fury: City of the Wolves

## Modes

- Combo Trials and BnB drills
- Motion Lab (QCF, QCB, DP, half-circle, charge, double-down, EWGF just-frame, 10x streaks)
- Custom trial builder (saved in the browser)

## Controls

Default keyboard layout is Hitbox directions (`A` left, `S` down, `D` right, `Space` up) plus the numpad for attacks. Home-row and WASD presets are included, and every bind can be remapped. USB and Bluetooth controllers are detected through the Web Gamepad API.

Stealth Mode (`F2` or `\`) switches the page to a muted input-diagnostics view.

## Scripts

```bash
npm install
npm run dev
npm run build
```

Progress, settings, keybinds, and custom trials stay in `localStorage`. Audio is muted by default.
