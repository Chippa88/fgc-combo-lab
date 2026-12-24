import type { GameId } from '../engine/types'

export type PresetId = 'hitbox-numpad' | 'hitbox-homerow' | 'wasd'

export type DirSlot = 'left' | 'right' | 'down' | 'up'

export type PadSource =
  | { kind: 'button'; index: number }
  | { kind: 'axis'; axis: number; dir: -1 | 1 }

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
  dirs: Record<DirSlot, PadSource[]>
  deadzone: number
}

export const DEFAULT_PAD_DIRS: Record<DirSlot, PadSource[]> = {
  left: [
    { kind: 'axis', axis: 0, dir: -1 },
    { kind: 'button', index: 14 },
  ],
  right: [
    { kind: 'axis', axis: 0, dir: 1 },
    { kind: 'button', index: 15 },
  ],
  up: [
    { kind: 'axis', axis: 1, dir: -1 },
    { kind: 'button', index: 12 },
  ],
  down: [
    { kind: 'axis', axis: 1, dir: 1 },
    { kind: 'button', index: 13 },
  ],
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

function usesNumpad(preset: PresetId): boolean {
  return preset === 'hitbox-numpad' || preset === 'wasd'
}

function tekkenFrom(src: Record<string, string>, preset: PresetId): Record<string, string> {
  if (usesNumpad(preset)) {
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
  if (usesNumpad(preset)) {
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
  if (usesNumpad(preset)) {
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

function fourButtonFrom(
  ids: [string, string, string, string],
  extras: Record<string, string>,
  homeExtras: Record<string, string>,
  preset: PresetId,
): Record<string, string> {
  if (usesNumpad(preset)) {
    return {
      [ids[0]]: 'Numpad2',
      [ids[1]]: 'Numpad5',
      [ids[2]]: 'Numpad8',
      [ids[3]]: 'Numpad6',
      ...extras,
    }
  }
  return {
    [ids[0]]: 'KeyU',
    [ids[1]]: 'KeyI',
    [ids[2]]: 'KeyO',
    [ids[3]]: 'KeyJ',
    ...homeExtras,
  }
}

function bbcfFrom(preset: PresetId): Record<string, string> {
  return fourButtonFrom(
    ['A', 'B', 'C', 'D'],
    { OD: 'Numpad9', RC: 'Numpad0' },
    { OD: 'KeyL', RC: 'KeyP' },
    preset,
  )
}

function mbtlFrom(preset: PresetId): Record<string, string> {
  return fourButtonFrom(
    ['A', 'B', 'C', 'D'],
    { SHIELD: 'Numpad3', MOON: 'Numpad9', RAPID: 'Numpad0' },
    { SHIELD: 'KeyK', MOON: 'KeyL', RAPID: 'KeyP' },
    preset,
  )
}

function tagFighterFrom(preset: PresetId, extras: Record<string, string>, homeExtras: Record<string, string>) {
  return fourButtonFrom(['L', 'M', 'H', 'S'], extras, homeExtras, preset)
}

function usf4From(src: Record<string, string>, preset: PresetId): Record<string, string> {
  if (usesNumpad(preset)) {
    return {
      LP: 'Numpad2',
      MP: 'Numpad5',
      HP: 'Numpad8',
      LK: 'Numpad3',
      MK: 'Numpad6',
      HK: 'Numpad9',
      FA: 'ShiftLeft',
      THROW: 'NumpadAdd',
    }
  }
  return {
    LP: src.LP,
    MP: src.MP,
    HP: src.HP,
    LK: src.LK,
    MK: src.MK,
    HK: src.HK,
    FA: src.PARRY,
    THROW: src.THROW,
  }
}

function mk1From(preset: PresetId): Record<string, string> {
  if (usesNumpad(preset)) {
    return {
      '1': 'Numpad2',
      '2': 'Numpad5',
      '3': 'Numpad3',
      '4': 'Numpad6',
      BLOCK: 'Numpad8',
      KAMEO: 'Numpad9',
      STANCE: 'Numpad0',
      THROW: 'NumpadAdd',
    }
  }
  return {
    '1': 'KeyU',
    '2': 'KeyI',
    '3': 'KeyJ',
    '4': 'KeyK',
    BLOCK: 'KeyO',
    KAMEO: 'KeyL',
    STANCE: 'KeyP',
    THROW: 'Semicolon',
  }
}

function tokonFrom(preset: PresetId): Record<string, string> {
  if (usesNumpad(preset)) {
    return {
      L: 'Numpad2',
      M: 'Numpad5',
      H: 'Numpad8',
      U: 'Numpad3',
      A: 'Numpad6',
      S: 'Numpad9',
      T: 'Numpad0',
      DASH: 'ShiftLeft',
      THROW: 'NumpadAdd',
    }
  }
  return {
    L: 'KeyU',
    M: 'KeyI',
    H: 'KeyO',
    U: 'KeyJ',
    A: 'KeyK',
    S: 'KeyL',
    T: 'KeyP',
    DASH: 'ShiftLeft',
    THROW: 'Semicolon',
  }
}

function cotwFrom(src: Record<string, string>, preset: PresetId): Record<string, string> {
  if (usesNumpad(preset)) {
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

  const src = preset === 'hitbox-homerow' ? HOMEROW_SF6 : NUMPAD_SF6
  let buttons = src
  if (game === 'tekken8') buttons = tekkenFrom(src, preset)
  if (game === 'strive') buttons = striveFrom(src, preset)
  if (game === 'cotw') buttons = cotwFrom(src, preset)
  if (game === '2xko') buttons = twoxkoFrom(preset)
  if (game === 'bbcf') buttons = bbcfFrom(preset)
  if (game === 'mbtl') buttons = mbtlFrom(preset)
  if (game === 'dbfz') {
    buttons = tagFighterFrom(
      preset,
      { A1: 'Numpad3', A2: 'Numpad9', SD: 'Numpad0', VANISH: 'ShiftLeft' },
      { A1: 'KeyK', A2: 'KeyL', SD: 'KeyP', VANISH: 'ShiftLeft' },
    )
  }
  if (game === 'umvc3') {
    buttons = tagFighterFrom(
      preset,
      { A1: 'Numpad3', A2: 'Numpad9' },
      { A1: 'KeyK', A2: 'KeyL' },
    )
  }
  if (game === 'usf4') buttons = usf4From(src, preset)
  if (game === 'mk1') buttons = mk1From(preset)
  if (game === 'tokon') buttons = tokonFrom(preset)
  return { ...dirs, buttons: { ...buttons } }
}

function withPadDirs(buttons: Record<string, number>): GamepadBinds {
  return {
    deadzone: 0.45,
    buttons,
    dirs: {
      left: DEFAULT_PAD_DIRS.left.map((s) => ({ ...s })),
      right: DEFAULT_PAD_DIRS.right.map((s) => ({ ...s })),
      up: DEFAULT_PAD_DIRS.up.map((s) => ({ ...s })),
      down: DEFAULT_PAD_DIRS.down.map((s) => ({ ...s })),
    },
  }
}

export function defaultGamepad(game: GameId): GamepadBinds {
  if (game === 'sf6') {
    return withPadDirs({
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
      })
  }
  if (game === 'tekken8') {
    return withPadDirs({ '1': 2, '2': 3, '3': 0, '4': 1, HEAT: 5, '12': 4, '34': 7 })
  }
  if (game === 'strive') {
    return withPadDirs({ P: 2, K: 0, S: 3, H: 1, D: 5, DASH: 7 })
  }
  if (game === '2xko') {
    return withPadDirs({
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
      })
  }
  if (game === 'bbcf') {
    return withPadDirs({ A: 2, B: 3, C: 5, D: 1, OD: 7, RC: 4 })
  }
  if (game === 'mbtl') {
    return withPadDirs({ A: 2, B: 3, C: 5, D: 1, SHIELD: 0, MOON: 7, RAPID: 4 })
  }
  if (game === 'dbfz') {
    return withPadDirs({ L: 2, M: 3, H: 5, S: 1, A1: 0, A2: 7, SD: 4, VANISH: 6 })
  }
  if (game === 'umvc3') {
    return withPadDirs({ L: 2, M: 3, H: 5, S: 1, A1: 0, A2: 7 })
  }
  if (game === 'usf4') {
    return withPadDirs({
      LP: 2,
      MP: 3,
      HP: 5,
      LK: 0,
      MK: 1,
      HK: 7,
      FA: 6,
      THROW: 4,
    })
  }
  if (game === 'mk1') {
    return withPadDirs({ '1': 2, '2': 3, '3': 0, '4': 1, BLOCK: 5, KAMEO: 7, STANCE: 4, THROW: 6 })
  }
  if (game === 'tokon') {
    return withPadDirs({ L: 2, M: 3, H: 5, U: 0, A: 1, S: 7, T: 4, DASH: 6, THROW: 10 })
  }
  return withPadDirs({ LP: 2, HP: 3, LK: 0, HK: 1, REV: 5, FEINT: 4 })
}

export const PRESET_LABELS: Record<PresetId, string> = {
  'hitbox-numpad': 'Hitbox + Numpad',
  wasd: 'WASD + Numpad',
  'hitbox-homerow': 'Home Row',
}
