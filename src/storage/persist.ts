import type { GameId, Leniency, SocdMode, TrialDef, TrialStep } from '../engine/types'
import {
  defaultGamepad,
  defaultKeyboard,
  type GamepadBinds,
  type KeyboardBinds,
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
  mode: 'trials' | 'lab' | 'custom'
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
  streak: number
  bestStreak: number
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
  const games = ['sf6', 'tekken8', 'strive', 'cotw', '2xko']
  if (!games.includes(settings.gameId)) return DEFAULT_SETTINGS
  return settings
}

export function saveSettings(settings: Settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

export function loadKeyboard(game: GameId, preset: PresetId, wasdUp: boolean): KeyboardBinds {
  const fallback = defaultKeyboard(game, preset, wasdUp)
  try {
    const raw = localStorage.getItem(`${KEYS_KEY}:${game}:${preset}`)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as KeyboardBinds
    return {
      ...fallback,
      ...parsed,
      buttons: { ...fallback.buttons, ...parsed.buttons },
    }
  } catch {
    return fallback
  }
}

export function saveKeyboard(game: GameId, preset: PresetId, binds: KeyboardBinds) {
  localStorage.setItem(`${KEYS_KEY}:${game}:${preset}`, JSON.stringify(binds))
}

export function loadGamepad(game: GameId): GamepadBinds {
  const fallback = defaultGamepad(game)
  try {
    const raw = localStorage.getItem(`${PAD_KEY}:${game}`)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as GamepadBinds
    return { ...fallback, ...parsed, buttons: { ...fallback.buttons, ...parsed.buttons } }
  } catch {
    return fallback
  }
}

export function saveGamepad(game: GameId, binds: GamepadBinds) {
  localStorage.setItem(`${PAD_KEY}:${game}`, JSON.stringify(binds))
}

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    if (!raw) return { trials: {}, ewgf: {} }
    return JSON.parse(raw) as ProgressState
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
  return { cleared: false, attempts: 0, successes: 0, streak: 0, bestStreak: 0 }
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
