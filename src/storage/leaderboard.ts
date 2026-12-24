const BOARD_KEY = 'combo-lab-leaderboard'
const PROFILE_KEY = 'combo-lab-player'

export type LeaderboardMetric = 'time' | 'consistency'

export interface PlayerProfile {
  tag: string
  controller: string
}

export interface LeaderboardEntry {
  id: string
  boardId: string
  metric: LeaderboardMetric
  tag: string
  controller: string
  date: string
  timeMs: number
  attempts: number
  cleanClears: number
  stages: number
  consistency: number
  rules: string
  perfectPct?: number
  socdMode?: string
  integrityVerified?: boolean
  integritySummary?: string
  minHoldFrames?: number
  impossibleSimultaneousOpposites?: number
  humanTimingVarianceMs?: number
}

export interface LeaderboardQuery {
  boardId: string
  metric: LeaderboardMetric
}

export interface LeaderboardAdapter {
  list(query: LeaderboardQuery): Promise<LeaderboardEntry[]>
  submit(entry: LeaderboardEntry): Promise<LeaderboardEntry[]>
}

export const DEFAULT_PROFILE: PlayerProfile = {
  tag: 'PLAYER',
  controller: 'Hitbox',
}

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY)
    if (!raw) return { ...DEFAULT_PROFILE }
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_PROFILE }
  }
}

export function saveProfile(profile: PlayerProfile) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
}

export function loadAllLocalRuns(): LeaderboardEntry[] {
  return readBoard()
}

function readBoard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(BOARD_KEY)
    if (!raw) return []
    return JSON.parse(raw) as LeaderboardEntry[]
  } catch {
    return []
  }
}

function writeBoard(entries: LeaderboardEntry[]) {
  localStorage.setItem(BOARD_KEY, JSON.stringify(entries))
}

function sortEntries(entries: LeaderboardEntry[], metric: LeaderboardMetric): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (metric === 'time') return a.timeMs - b.timeMs || a.attempts - b.attempts
    return b.consistency - a.consistency || a.attempts - b.attempts || a.timeMs - b.timeMs
  })
}

export class LocalLeaderboardAdapter implements LeaderboardAdapter {
  async list(query: LeaderboardQuery): Promise<LeaderboardEntry[]> {
    return sortEntries(
      readBoard().filter((e) => e.boardId === query.boardId && e.metric === query.metric),
      query.metric,
    )
  }

  async submit(entry: LeaderboardEntry): Promise<LeaderboardEntry[]> {
    const next = [...readBoard(), entry]
    writeBoard(next)
    return this.list({ boardId: entry.boardId, metric: entry.metric })
  }
}

export const localLeaderboardAdapter: LeaderboardAdapter = new LocalLeaderboardAdapter()

export let leaderboardAdapter: LeaderboardAdapter = localLeaderboardAdapter

export function setLeaderboardAdapter(adapter: LeaderboardAdapter) {
  leaderboardAdapter = adapter
}

export function formatTime(ms: number): string {
  const clamped = Math.max(0, ms)
  const minutes = Math.floor(clamped / 60000)
  const seconds = Math.floor((clamped % 60000) / 1000)
  const millis = Math.floor(clamped % 1000)
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`
}

export function runReceipt(entry: LeaderboardEntry): string {
  return [
    `FGC Combo Lab run receipt`,
    `Board: ${entry.boardId}`,
    `Player: ${entry.tag} · ${entry.controller}`,
    `Date: ${entry.date}`,
    `Time: ${formatTime(entry.timeMs)}`,
    `Clean clears: ${entry.cleanClears}/${entry.stages}`,
    `Attempts: ${entry.attempts}`,
    `Consistency: ${entry.consistency}%`,
    `Perfect: ${entry.perfectPct ?? 0}%`,
    `Integrity: ${entry.integritySummary ?? (entry.integrityVerified ? 'SOCD Verified' : 'Unverified')}`,
    `Rules: ${entry.rules}`,
  ].join('\n')
}
