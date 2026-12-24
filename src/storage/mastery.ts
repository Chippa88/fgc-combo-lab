import type { GameId } from '../engine/types'
import { consistencyPct, perfectRatePct } from '../engine/grading'

const KEY = 'combo-lab-mastery'
const DAILY_KEY = 'combo-lab-daily-streak'

export type MasteryEntryType = 'move' | 'bnb' | 'legendary' | 'trial'
export type ControllerType = 'Hitbox' | 'Fightstick' | 'Gamepad' | 'Keyboard'
export type MasteryStatus = 'unstarted' | 'clear' | 'perfect'

export interface MasteryRecord {
  gameId: GameId
  characterId: string
  entryId: string
  entryType: MasteryEntryType
  attempts: number
  clears: number
  perfectClears: number
  bestStreak: number
  streak: number
  lastClearedAt: string | null
  controllerType: ControllerType
}

export type MasteryState = Record<string, MasteryRecord>

export interface DailyStreakState {
  lastDate: string
  streak: number
}

export function masteryKey(
  gameId: string,
  characterId: string,
  entryType: MasteryEntryType,
  entryId: string,
): string {
  return `${gameId}:${characterId}:${entryType}:${entryId}`
}

export function emptyMastery(
  gameId: GameId,
  characterId: string,
  entryId: string,
  entryType: MasteryEntryType,
  controllerType: ControllerType = 'Hitbox',
): MasteryRecord {
  return {
    gameId,
    characterId,
    entryId,
    entryType,
    attempts: 0,
    clears: 0,
    perfectClears: 0,
    bestStreak: 0,
    streak: 0,
    lastClearedAt: null,
    controllerType,
  }
}

export function loadMastery(): MasteryState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return {}
    return JSON.parse(raw) as MasteryState
  } catch {
    return {}
  }
}

export function saveMastery(state: MasteryState) {
  localStorage.setItem(KEY, JSON.stringify(state))
}

export function recordMastery(
  state: MasteryState,
  args: {
    gameId: GameId
    characterId: string
    entryId: string
    entryType: MasteryEntryType
    ok: boolean
    perfect: boolean
    controllerType: ControllerType
    at?: string
  },
): MasteryState {
  const key = masteryKey(args.gameId, args.characterId, args.entryType, args.entryId)
  const cur = state[key] ?? emptyMastery(args.gameId, args.characterId, args.entryId, args.entryType)
  const streak = args.ok ? cur.streak + 1 : 0
  return {
    ...state,
    [key]: {
      ...cur,
      attempts: cur.attempts + 1,
      clears: cur.clears + (args.ok ? 1 : 0),
      perfectClears: cur.perfectClears + (args.ok && args.perfect ? 1 : 0),
      streak,
      bestStreak: Math.max(cur.bestStreak, streak),
      lastClearedAt: args.ok ? (args.at ?? new Date().toISOString()) : cur.lastClearedAt,
      controllerType: args.controllerType,
    },
  }
}

export function masteryStatus(record: MasteryRecord | undefined): MasteryStatus {
  if (!record || record.clears <= 0) return 'unstarted'
  if (record.perfectClears > 0) return 'perfect'
  return 'clear'
}

export function recordRates(record: MasteryRecord | undefined): {
  consistency: number
  perfect: number
  label: string
} {
  const attempts = record?.attempts ?? 0
  const clears = record?.clears ?? 0
  const perfectClears = record?.perfectClears ?? 0
  const consistency = consistencyPct(clears, attempts)
  const perfect = perfectRatePct(perfectClears, clears)
  return {
    consistency,
    perfect,
    label: `${consistency}% Consistent · ${perfect}% Perfect`,
  }
}

export function mergeMastery(local: MasteryState, remote: MasteryState): MasteryState {
  const next: MasteryState = { ...local }
  for (const [key, remoteRow] of Object.entries(remote)) {
    const localRow = next[key]
    if (!localRow) {
      next[key] = remoteRow
      continue
    }
    next[key] = {
      ...localRow,
      attempts: Math.max(localRow.attempts, remoteRow.attempts),
      clears: Math.max(localRow.clears, remoteRow.clears),
      perfectClears: Math.max(localRow.perfectClears, remoteRow.perfectClears),
      bestStreak: Math.max(localRow.bestStreak, remoteRow.bestStreak),
      streak: Math.max(localRow.streak, remoteRow.streak),
      lastClearedAt:
        (localRow.lastClearedAt ?? '') >= (remoteRow.lastClearedAt ?? '')
          ? localRow.lastClearedAt
          : remoteRow.lastClearedAt,
      controllerType: localRow.controllerType || remoteRow.controllerType,
    }
  }
  return next
}

export function exportProgressBackup(payload: unknown): string {
  return JSON.stringify(payload, null, 2)
}

export function parseProgressBackup(raw: string): unknown {
  return JSON.parse(raw) as unknown
}

export function loadDailyStreak(): DailyStreakState {
  try {
    const raw = localStorage.getItem(DAILY_KEY)
    if (!raw) return { lastDate: '', streak: 0 }
    return JSON.parse(raw) as DailyStreakState
  } catch {
    return { lastDate: '', streak: 0 }
  }
}

export function saveDailyStreak(state: DailyStreakState) {
  localStorage.setItem(DAILY_KEY, JSON.stringify(state))
}

export function bumpDailyStreak(today: string, prev = loadDailyStreak()): DailyStreakState {
  if (prev.lastDate === today) return prev
  const yesterday = shiftDate(today, -1)
  const streak = prev.lastDate === yesterday ? prev.streak + 1 : 1
  const next = { lastDate: today, streak }
  saveDailyStreak(next)
  return next
}

function shiftDate(stamp: string, days: number): string {
  const date = new Date(`${stamp}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function normalizeController(badge: string): ControllerType {
  const value = badge.toLowerCase()
  if (value.includes('fight') || value.includes('stick') || value.includes('lever')) return 'Fightstick'
  if (value.includes('pad') || value.includes('game')) return 'Gamepad'
  if (value.includes('key')) return 'Keyboard'
  return 'Hitbox'
}
