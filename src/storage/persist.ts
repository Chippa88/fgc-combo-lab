import { GAME_IDS, type GameId, type Leniency, type SocdMode, type TrialDef, type TrialStep } from '../engine/types'
import {
  DEFAULT_PAD_DIRS,
  defaultGamepad,
  defaultKeyboard,
  type DirSlot,
  type GamepadBinds,
  type KeyboardBinds,
  type PadSource,
  type PresetId,
} from '../input/presets'

const SETTINGS_KEY = 'combo-lab-settings'
const KEYS_KEY = 'combo-lab-keyboard'
const PAD_KEY = 'combo-lab-gamepad'
const PROGRESS_KEY = 'combo-lab-progress'
const CUSTOM_KEY = 'combo-lab-custom'

export interface Settings {
  gameId: GameId
  characterId: string
  trialId: string
  mode: 'trials' | 'lab' | 'custom' | 'moves' | 'rehearsal' | 'legendary' | 'boss' | 'movedex' | 'stats' | 'profile'
  preset: PresetId
  wasdUp: boolean
  socd: SocdMode
  leniency: Leniency
  audio: boolean
  stealth: boolean
  streakGoal: 3 | 5 | 10
}

export interface TrialProgress {
  cleared: boolean
  attempts: number
  successes: number
  perfectClears: number
  streak: number
  bestStreak: number
  lastClearedAt: string | null
}

export interface EwgfStats {
  attempts: number
  electrics: number
}

export interface ProgressState {
  trials: Record<string, TrialProgress>
  ewgf: Record<string, EwgfStats>
}

export const DEFAULT_SETTINGS: Settings = {
  gameId: 'sf6',
  characterId: 'chun-li',
  trialId: 'chun-2',
  mode: 'trials',
  preset: 'hitbox-numpad',
  wasdUp: false,
  socd: 'neutral',
  leniency: 'standard',
  audio: false,
  stealth: false,
  streakGoal: 5,
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return { ...fallback, ...JSON.parse(raw) } as T
  } catch {
    return fallback
  }
}

export function loadSettings(): Settings {
  const settings = read(SETTINGS_KEY, DEFAULT_SETTINGS)
  if (!GAME_IDS.includes(settings.gameId)) return DEFAULT_SETTINGS
  const modes = ['trials', 'lab', 'custom', 'moves', 'rehearsal', 'legendary', 'boss', 'movedex', 'stats', 'profile']
  if (!modes.includes(settings.mode)) settings.mode = 'trials'
  return settings
}

export function saveSettings(settings: Settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

function mergeKeyboard(fallback: KeyboardBinds, parsed: Partial<KeyboardBinds>): KeyboardBinds {
  return {
    ...fallback,
    ...parsed,
    buttons: { ...fallback.buttons, ...(parsed.buttons ?? {}) },
  }
}

function readKeyboard(key: string): KeyboardBinds | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw) as KeyboardBinds
  } catch {
    return null
  }
}

export function loadKeyboard(game: GameId, preset: PresetId, wasdUp: boolean): KeyboardBinds {
  const fallback = defaultKeyboard(game, 'hitbox-numpad', wasdUp)
  const saved = readKeyboard(`${KEYS_KEY}:${game}`)
  if (saved) return mergeKeyboard(fallback, saved)
  const legacy =
    readKeyboard(`${KEYS_KEY}:${game}:${preset}`) ??
    readKeyboard(`${KEYS_KEY}:${game}:hitbox-numpad`)
  if (legacy) return mergeKeyboard(fallback, legacy)
  return defaultKeyboard(game, preset, wasdUp)
}

export function saveKeyboard(game: GameId, binds: KeyboardBinds) {
  localStorage.setItem(`${KEYS_KEY}:${game}`, JSON.stringify(binds))
}

function cloneDirs(dirs: Record<DirSlot, PadSource[]>): Record<DirSlot, PadSource[]> {
  return {
    left: dirs.left.map((s) => ({ ...s })),
    right: dirs.right.map((s) => ({ ...s })),
    up: dirs.up.map((s) => ({ ...s })),
    down: dirs.down.map((s) => ({ ...s })),
  }
}

export function loadGamepad(game: GameId): GamepadBinds {
  const fallback = defaultGamepad(game)
  try {
    const raw = localStorage.getItem(`${PAD_KEY}:${game}`)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<GamepadBinds>
    return {
      deadzone: parsed.deadzone ?? fallback.deadzone,
      buttons: { ...fallback.buttons, ...(parsed.buttons ?? {}) },
      dirs: parsed.dirs ? cloneDirs({ ...DEFAULT_PAD_DIRS, ...parsed.dirs }) : cloneDirs(fallback.dirs),
    }
  } catch {
    return fallback
  }
}

export function saveGamepad(game: GameId, binds: GamepadBinds) {
  localStorage.setItem(`${PAD_KEY}:${game}`, JSON.stringify(binds))
}

export function loadPreset(game: GameId, fallback: PresetId): PresetId {
  const raw = localStorage.getItem(`combo-lab-preset:${game}`)
  if (raw === 'hitbox-numpad' || raw === 'hitbox-homerow' || raw === 'wasd') return raw
  return fallback
}

export function savePreset(game: GameId, preset: PresetId) {
  localStorage.setItem(`combo-lab-preset:${game}`, preset)
}

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    if (!raw) return { trials: {}, ewgf: {} }
    const parsed = JSON.parse(raw) as ProgressState
    const trials: Record<string, TrialProgress> = {}
    for (const [key, row] of Object.entries(parsed.trials ?? {})) {
      trials[key] = { ...emptyTrialProgress(), ...row }
    }
    return { trials, ewgf: parsed.ewgf ?? {} }
  } catch {
    return { trials: {}, ewgf: {} }
  }
}

export function saveProgress(progress: ProgressState) {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress))
}

export function progressKey(game: GameId, characterId: string, trialId: string): string {
  return `${game}:${characterId}:${trialId}`
}

export function emptyTrialProgress(): TrialProgress {
  return {
    cleared: false,
    attempts: 0,
    successes: 0,
    perfectClears: 0,
    streak: 0,
    bestStreak: 0,
    lastClearedAt: null,
  }
}

export function loadCustom(): TrialDef[] {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY)
    if (!raw) return []
    return JSON.parse(raw) as TrialDef[]
  } catch {
    return []
  }
}

export function saveCustom(trials: TrialDef[]) {
  localStorage.setItem(CUSTOM_KEY, JSON.stringify(trials))
}

export function makeCustomTrial(
  name: string,
  steps: TrialStep[],
): TrialDef {
  return {
    id: `custom-${Date.now()}`,
    name,
    difficulty: 'Medium',
    summary: 'Custom trial',
    steps,
  }
}
