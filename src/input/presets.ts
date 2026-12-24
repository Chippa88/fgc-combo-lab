import type { GameId } from '../engine/types'

export type PresetId = 'hitbox-numpad' | 'hitbox-homerow' | 'wasd'

export interface KeyboardBinds {
  left: string
  right: string
  down: string
  up: string
  upAlt: string
  buttons: Record<string, string>
}

export interface GamepadBinds {
  buttons: Record<string, number>
  deadzone: number
}

const NUMPAD_SF6: Record<string, string> = {
  LP: 'Numpad2',
  MP: 'Numpad5',
  HP: 'Numpad8',
  LK: 'Numpad3',
  MK: 'Numpad6',
  HK: 'Numpad9',
  DI: 'Numpad0',
  PARRY: 'ShiftLeft',
  THROW: 'NumpadAdd',
  ODK: 'NumpadEnter',
}

const HOMEROW_SF6: Record<string, string> = {
  LP: 'KeyU',
  MP: 'KeyI',
  HP: 'KeyO',
  LK: 'KeyJ',
  MK: 'KeyK',
  HK: 'KeyL',
  DI: 'KeyP',
  PARRY: 'ShiftLeft',
  THROW: 'KeyN',
  ODK: 'KeyM',
}

const WASD_SF6: Record<string, string> = {
  LP: 'KeyU',
  MP: 'KeyI',
  HP: 'KeyO',
  LK: 'KeyJ',
  MK: 'KeyK',
  HK: 'KeyL',
  DI: 'Semicolon',
  PARRY: 'ShiftLeft',
  THROW: 'KeyN',
  ODK: 'KeyM',
}

function tekkenFrom(src: Record<string, string>, preset: PresetId): Record<string, string> {
  if (preset === 'hitbox-numpad') {
    return {
      '1': 'Numpad2',
      '2': 'Numpad5',
      '3': 'Numpad3',
      '4': 'Numpad6',
      HEAT: 'Numpad8',
      '12': 'Numpad0',
      '34': 'NumpadAdd',
    }
  }
  return {
    '1': src.LP,
    '2': src.MP,
    '3': src.LK,
    '4': src.MK,
    HEAT: src.HP,
    '12': src.DI,
    '34': src.THROW,
  }
}

function striveFrom(src: Record<string, string>, preset: PresetId): Record<string, string> {
  if (preset === 'hitbox-numpad') {
    return {
      P: 'Numpad2',
      K: 'Numpad3',
      S: 'Numpad5',
      H: 'Numpad6',
      D: 'Numpad8',
      DASH: 'Numpad9',
    }
  }
  return {
    P: src.LP,
    K: src.LK,
    S: src.MP,
    H: src.MK,
    D: src.HP,
    DASH: src.HK,
  }
}

function twoxkoFrom(preset: PresetId): Record<string, string> {
  if (preset === 'hitbox-numpad') {
    return {
      L: 'Numpad2',
      M: 'Numpad5',
      H: 'Numpad8',
      S1: 'Numpad3',
      S2: 'Numpad6',
      T: 'Numpad9',
      DASH: 'Numpad0',
      PARRY: 'ShiftLeft',
      THROW: 'NumpadAdd',
      SUPER1: 'NumpadEnter',
      SUPER2: 'NumpadSubtract',
      ULT: 'NumpadDecimal',
    }
  }
  return {
    L: 'KeyJ',
    M: 'KeyK',
    H: 'KeyL',
    S1: 'KeyU',
    S2: 'KeyI',
    T: 'KeyO',
    DASH: 'KeyP',
    PARRY: 'ShiftLeft',
    THROW: 'Semicolon',
    SUPER1: 'KeyN',
    SUPER2: 'KeyM',
    ULT: 'KeyH',
  }
}

function cotwFrom(src: Record<string, string>, preset: PresetId): Record<string, string> {
  if (preset === 'hitbox-numpad') {
    return {
      LP: 'Numpad2',
      HP: 'Numpad5',
      LK: 'Numpad3',
      HK: 'Numpad6',
      REV: 'Numpad8',
      FEINT: 'ShiftLeft',
    }
  }
  return {
    LP: src.LP,
    HP: src.MP,
    LK: src.LK,
    HK: src.MK,
    REV: src.HP,
    FEINT: src.PARRY,
  }
}

export function defaultKeyboard(game: GameId, preset: PresetId, wasdUp: boolean): KeyboardBinds {
  const dirs =
    preset === 'wasd'
      ? { left: 'KeyA', right: 'KeyD', down: 'KeyS', up: 'KeyW', upAlt: wasdUp ? 'Space' : '' }
      : {
          left: 'KeyA',
          right: 'KeyD',
          down: 'KeyS',
          up: 'Space',
          upAlt: wasdUp ? 'KeyW' : '',
        }

  const src = preset === 'hitbox-numpad' ? NUMPAD_SF6 : preset === 'wasd' ? WASD_SF6 : HOMEROW_SF6
  let buttons = src
  if (game === 'tekken8') buttons = tekkenFrom(src, preset)
  if (game === 'strive') buttons = striveFrom(src, preset)
  if (game === 'cotw') buttons = cotwFrom(src, preset)
  if (game === '2xko') buttons = twoxkoFrom(preset)
  return { ...dirs, buttons: { ...buttons } }
}

export function defaultGamepad(game: GameId): GamepadBinds {
  if (game === 'sf6') {
    return {
      deadzone: 0.45,
      buttons: {
        LP: 2,
        MP: 3,
        HP: 5,
        LK: 0,
        MK: 1,
        HK: 7,
        DI: 4,
        PARRY: 6,
        THROW: 10,
        ODK: 11,
      },
    }
  }
  if (game === 'tekken8') {
    return {
      deadzone: 0.45,
      buttons: { '1': 2, '2': 3, '3': 0, '4': 1, HEAT: 5, '12': 4, '34': 7 },
    }
  }
  if (game === 'strive') {
    return {
      deadzone: 0.45,
      buttons: { P: 2, K: 0, S: 3, H: 1, D: 5, DASH: 7 },
    }
  }
  if (game === '2xko') {
    return {
      deadzone: 0.45,
      buttons: {
        L: 2,
        M: 3,
        H: 5,
        S1: 0,
        S2: 1,
        T: 7,
        DASH: 4,
        PARRY: 6,
        THROW: 10,
        SUPER1: 11,
        SUPER2: 8,
        ULT: 9,
      },
    }
  }
  return {
    deadzone: 0.45,
    buttons: { LP: 2, HP: 3, LK: 0, HK: 1, REV: 5, FEINT: 4 },
  }
}

export const PRESET_LABELS: Record<PresetId, string> = {
  'hitbox-numpad': 'Hitbox + Numpad',
  'hitbox-homerow': 'Hitbox + Home Row',
  wasd: 'Full WASD',
}
