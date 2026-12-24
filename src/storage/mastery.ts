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

const BASELINE_KEY = 'combo-lab-mastery-baseline'
const IDB_NAME = 'combo-lab-mastery'
const IDB_STORE = 'state'

type CompactRow = [number, number, number, number, number, string | null, ControllerType]

function compactState(state: MasteryState): Record<string, CompactRow> {
  const out: Record<string, CompactRow> = {}
  for (const [key, row] of Object.entries(state)) {
    if (row.attempts <= 0 && row.clears <= 0) continue
    out[key] = [
      row.attempts,
      row.clears,
      row.perfectClears,
      row.bestStreak,
      row.streak,
      row.lastClearedAt,
      row.controllerType,
    ]
  }
  return out
}

function expandCompact(raw: Record<string, CompactRow | MasteryRecord>): MasteryState {
  const out: MasteryState = {}
  for (const [key, value] of Object.entries(raw)) {
    if (Array.isArray(value)) {
      const [gameId, characterId, entryType, ...rest] = key.split(':')
      const entryId = rest.join(':')
      out[key] = {
        gameId: gameId as GameId,
        characterId,
        entryType: entryType as MasteryEntryType,
        entryId,
        attempts: value[0] ?? 0,
        clears: value[1] ?? 0,
        perfectClears: value[2] ?? 0,
        bestStreak: value[3] ?? 0,
        streak: value[4] ?? 0,
        lastClearedAt: value[5] ?? null,
        controllerType: value[6] ?? 'Hitbox',
      }
    } else {
      out[key] = value
    }
  }
  return out
}

function readLocalMastery(): MasteryState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return {}
    return expandCompact(JSON.parse(raw) as Record<string, CompactRow | MasteryRecord>)
  } catch {
    return {}
  }
}

function writeLocalMastery(state: MasteryState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(compactState(state)))
  } catch (err) {
    if (!(err instanceof DOMException && err.name === 'QuotaExceededError')) throw err
  }
}

function openMasteryDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) req.result.createObjectStore(IDB_STORE)
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

export function loadMastery(): MasteryState {
  return readLocalMastery()
}

export async function hydrateMastery(): Promise<MasteryState> {
  const local = readLocalMastery()
  const db = await openMasteryDb()
  if (!db) return local
  const stored = await new Promise<MasteryState | null>((resolve) => {
    const tx = db.transaction(IDB_STORE, 'readonly')
    const req = tx.objectStore(IDB_STORE).get('mastery')
    req.onsuccess = () => resolve((req.result as MasteryState | undefined) ?? null)
    req.onerror = () => resolve(null)
  })
  db.close()
  if (!stored) return local
  return mergeMastery(local, stored)
}

export function saveMastery(state: MasteryState) {
  writeLocalMastery(state)
  void openMasteryDb().then((db) => {
    if (!db) return
    const tx = db.transaction(IDB_STORE, 'readwrite')
    tx.objectStore(IDB_STORE).put(state, 'mastery')
    tx.oncomplete = () => db.close()
  })
}

export function loadMasteryBaseline(): MasteryState {
  try {
    const raw = localStorage.getItem(BASELINE_KEY)
    if (!raw) return {}
    return expandCompact(JSON.parse(raw) as Record<string, CompactRow | MasteryRecord>)
  } catch {
    return {}
  }
}

export function saveMasteryBaseline(state: MasteryState) {
  try {
    localStorage.setItem(BASELINE_KEY, JSON.stringify(compactState(state)))
  } catch {
    // Baseline is a sync helper; IndexedDB still holds the full mastery map.
  }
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
    label: attempts <= 0 ? '' : `${consistency}% Consistent · ${perfect}% Perfect`,
  }
}

export function mergeMastery(
  local: MasteryState,
  remote: MasteryState,
  baseline: MasteryState = {},
): MasteryState {
  const keys = new Set([...Object.keys(local), ...Object.keys(remote)])
  const next: MasteryState = {}
  for (const key of keys) {
    const localRow = local[key]
    const remoteRow = remote[key]
    const base = baseline[key]
    if (!localRow && remoteRow) {
      next[key] = remoteRow
      continue
    }
    if (localRow && !remoteRow) {
      next[key] = localRow
      continue
    }
    if (!localRow || !remoteRow) continue
    const unsyncedAttempts = Math.max(0, localRow.attempts - (base?.attempts ?? 0))
    const unsyncedClears = Math.max(0, localRow.clears - (base?.clears ?? 0))
    const unsyncedPerfect = Math.max(0, localRow.perfectClears - (base?.perfectClears ?? 0))
    next[key] = {
      ...localRow,
      attempts: remoteRow.attempts + unsyncedAttempts,
      clears: remoteRow.clears + unsyncedClears,
      perfectClears: remoteRow.perfectClears + unsyncedPerfect,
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
