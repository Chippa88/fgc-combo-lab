import type { GameId, TrialDef } from '../engine/types'
import { allBnbTracks, bnbTracksFor } from './bnbTracks'
import { allLegendaryTracks, legendaryTracksFor } from './legendaryTracks'

export type RushKind =
  | 'daily'
  | 'game-bnb'
  | 'game-legendary'
  | 'ultimate'
  | 'custom'

export type RushRules = 'standard' | 'sudden-death' | 'max-attempts'

export interface RushStage {
  gameId: GameId
  characterId: string
  trialId: string
  kind: 'bnb' | 'legendary'
}

export interface ChallengePayload {
  v: 1
  kind: RushKind
  gameId?: GameId
  rules: RushRules
  maxAttempts: number
  stages: RushStage[]
  date?: string
}

export interface RushRunState {
  boardId: string
  kind: RushKind
  rules: RushRules
  maxAttempts: number
  stages: RushStage[]
  stageIndex: number
  attempts: number
  stageAttempts: number
  cleanClears: number
  startedAt: number
  finished: boolean
  failed: boolean
  date?: string
}

const GAMES: GameId[] = ['sf6', 'tekken8', 'strive', 'cotw', '2xko']

export function todayStamp(now = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function hashSeed(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(rng: () => number, items: T[]): T {
  return items[Math.floor(rng() * items.length)] ?? items[0]
}

export function dailyStages(date = todayStamp()): RushStage[] {
  const rng = mulberry32(hashSeed(`fgc-daily-${date}`))
  const stages: RushStage[] = []
  for (let i = 0; i < 10; i += 1) {
    const gameId = GAMES[i % GAMES.length]
    const useLegendary = i % 2 === 1
    if (useLegendary) {
      const pool = legendaryTracksFor(gameId)
      const hit = pick(rng, pool)
      stages.push({
        gameId,
        characterId: hit.characterId,
        trialId: hit.id,
        kind: 'legendary',
      })
    } else {
      const pool = bnbTracksFor(gameId)
      const hit = pick(rng, pool)
      stages.push({
        gameId,
        characterId: hit.characterId,
        trialId: hit.trialId,
        kind: 'bnb',
      })
    }
  }
  return stages
}

export function gameBnbStages(gameId: GameId): RushStage[] {
  return bnbTracksFor(gameId).map((entry) => ({
    gameId,
    characterId: entry.characterId,
    trialId: entry.trialId,
    kind: 'bnb' as const,
  }))
}

export function gameLegendaryStages(gameId: GameId): RushStage[] {
  return legendaryTracksFor(gameId).map((entry) => ({
    gameId,
    characterId: entry.characterId,
    trialId: entry.id,
    kind: 'legendary' as const,
  }))
}

export function ultimateStages(): RushStage[] {
  const stages: RushStage[] = []
  for (const gameId of GAMES) {
    const bnb = bnbTracksFor(gameId)[0]
    const legendary = legendaryTracksFor(gameId)[0]
    stages.push({
      gameId,
      characterId: bnb.characterId,
      trialId: bnb.trialId,
      kind: 'bnb',
    })
    stages.push({
      gameId,
      characterId: legendary.characterId,
      trialId: legendary.id,
      kind: 'legendary',
    })
  }
  return stages
}

export function catalogStages(): RushStage[] {
  return [
    ...allBnbTracks().map((entry) => ({
      gameId: entry.gameId,
      characterId: entry.characterId,
      trialId: entry.trialId,
      kind: 'bnb' as const,
    })),
    ...allLegendaryTracks().map((entry) => ({
      gameId: entry.gameId,
      characterId: entry.characterId,
      trialId: entry.id,
      kind: 'legendary' as const,
    })),
  ]
}

export function boardIdFor(kind: RushKind, gameId?: GameId, date?: string): string {
  if (kind === 'daily') return `daily:${date ?? todayStamp()}`
  if (kind === 'game-bnb') return `game-bnb:${gameId}`
  if (kind === 'game-legendary') return `game-legendary:${gameId}`
  if (kind === 'ultimate') return 'ultimate'
  return 'custom'
}

export function encodeChallenge(payload: ChallengePayload): string {
  const json = JSON.stringify(payload)
  const bytes = new TextEncoder().encode(json)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

export function decodeChallenge(code: string): ChallengePayload | null {
  try {
    const padded = code.replace(/-/g, '+').replace(/_/g, '/')
    const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4))
    const bin = atob(padded + pad)
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as ChallengePayload
    if (parsed?.v !== 1 || !Array.isArray(parsed.stages) || parsed.stages.length === 0) return null
    return parsed
  } catch {
    return null
  }
}

export function challengeUrl(code: string): string {
  const url = new URL(window.location.href)
  url.searchParams.set('challenge', code)
  return url.toString()
}

export function readChallengeFromLocation(): ChallengePayload | null {
  const code = new URLSearchParams(window.location.search).get('challenge')
  if (!code) return null
  return decodeChallenge(code)
}

export function findStageTrial(
  stage: RushStage,
  bnb: TrialDef[],
  legendary: TrialDef[],
): TrialDef | null {
  const pool = stage.kind === 'bnb' ? bnb : legendary
  return pool.find((t) => t.id === stage.trialId) ?? null
}

export function startRun(
  kind: RushKind,
  stages: RushStage[],
  rules: RushRules,
  maxAttempts: number,
  gameId?: GameId,
  date?: string,
): RushRunState {
  return {
    boardId: boardIdFor(kind, gameId, date),
    kind,
    rules,
    maxAttempts,
    stages,
    stageIndex: 0,
    attempts: 0,
    stageAttempts: 0,
    cleanClears: 0,
    startedAt: Date.now(),
    finished: false,
    failed: false,
    date,
  }
}

export function applyStageResult(run: RushRunState, ok: boolean): RushRunState {
  const attempts = run.attempts + 1
  const stageAttempts = run.stageAttempts + 1
  if (ok) {
    const nextIndex = run.stageIndex + 1
    const finished = nextIndex >= run.stages.length
    return {
      ...run,
      attempts,
      stageAttempts: 0,
      cleanClears: run.cleanClears + (stageAttempts === 1 ? 1 : 0),
      stageIndex: finished ? run.stageIndex : nextIndex,
      finished,
    }
  }
  if (run.rules === 'sudden-death') {
    return { ...run, attempts, stageAttempts, failed: true, finished: true }
  }
  if (run.rules === 'max-attempts' && stageAttempts >= run.maxAttempts) {
    return { ...run, attempts, stageAttempts, failed: true, finished: true }
  }
  return { ...run, attempts, stageAttempts }
}

export function runConsistency(run: RushRunState): number {
  if (run.attempts === 0) return 0
  const clears = run.finished && !run.failed ? run.stages.length : run.stageIndex
  return Math.round((clears / run.attempts) * 100)
}
