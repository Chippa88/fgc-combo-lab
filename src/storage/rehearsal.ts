import { REHEARSAL_REP_TARGET } from '../data/trackTypes'

const KEY = 'combo-lab-rehearsal'

export interface RehearsalStats {
  cleanReps: number
  bestStreak: number
  attempts: number
  successes: number
}

export type RehearsalState = Record<string, RehearsalStats>

export function emptyRehearsal(): RehearsalStats {
  return { cleanReps: 0, bestStreak: 0, attempts: 0, successes: 0 }
}

export function rehearsalKey(gameId: string, characterId: string, trialId: string): string {
  return `${gameId}:${characterId}:${trialId}`
}

export function loadRehearsal(): RehearsalState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return {}
    return JSON.parse(raw) as RehearsalState
  } catch {
    return {}
  }
}

export function saveRehearsal(state: RehearsalState) {
  localStorage.setItem(KEY, JSON.stringify(state))
}

export function recordRehearsal(
  state: RehearsalState,
  key: string,
  ok: boolean,
): RehearsalState {
  const cur = state[key] ?? emptyRehearsal()
  const cleanReps = ok ? Math.min(REHEARSAL_REP_TARGET, cur.cleanReps + 1) : 0
  const streak = ok ? cur.cleanReps + 1 : 0
  return {
    ...state,
    [key]: {
      cleanReps,
      bestStreak: Math.max(cur.bestStreak, streak),
      attempts: cur.attempts + 1,
      successes: cur.successes + (ok ? 1 : 0),
    },
  }
}

export function consistencyPct(stats: RehearsalStats): number {
  if (stats.attempts === 0) return 0
  return Math.round((stats.successes / stats.attempts) * 100)
}
