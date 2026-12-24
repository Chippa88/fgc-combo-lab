import type { GameId } from '../engine/types'
import { publicAssetUrl } from './publicUrl'
import { stripMoveNotesHtml } from './stripHtml'

export type MoveCategory = 'normal' | 'unique' | 'special' | 'super' | 'throw'

export interface MoveData {
  id: string
  name: string
  notation: string
  category: MoveCategory
  startup: string | null
  active: string | null
  recovery: string | null
  total: string | null
  onHit: string | null
  onBlock: string | null
  damage: string | null
  guard: string | null
  cancel: string | null
  notes: string | null
}

export interface RosterCharacter {
  id: string
  name: string
  moveCount: number
  framedMoves: number
}

export interface GameRosterFile {
  game: GameId
  source: string
  fetchedAt: string
  characters: RosterCharacter[]
}

export interface CharacterMovesFile {
  id: string
  name: string
  game: GameId
  source: string
  fetchedAt: string
  moves: MoveData[]
}

export interface CoverageFile {
  fetchedAt: string
  games: Record<
    string,
    {
      source: string
      characters: number
      moves: number
      movesWithFrameData: number
      error?: string
    }
  >
}

const rosterCache = new Map<GameId, GameRosterFile>()
const moveCache = new Map<string, CharacterMovesFile>()

export function dash(value: string | null | undefined): string {
  return value && value.trim() ? value : '—'
}

export function firstFrameNumber(value: string | null | undefined): number | null {
  if (!value) return null
  const match = String(value).match(/-?\d+/)
  if (!match) return null
  const n = Number(match[0])
  return Number.isFinite(n) ? n : null
}

export async function loadRoster(game: GameId): Promise<GameRosterFile | null> {
  const cached = rosterCache.get(game)
  if (cached) return cached
  try {
    const res = await fetch(publicAssetUrl(`data/${game}/roster.json`))
    if (!res.ok) return null
    const data = (await res.json()) as GameRosterFile
    rosterCache.set(game, data)
    return data
  } catch {
    return null
  }
}

export async function loadCharacterMoves(
  game: GameId,
  characterId: string,
): Promise<CharacterMovesFile | null> {
  const key = `${game}:${characterId}`
  const cached = moveCache.get(key)
  if (cached) return cached
  try {
    const res = await fetch(publicAssetUrl(`data/${game}/${characterId}.json`))
    if (!res.ok) return null
    const data = (await res.json()) as CharacterMovesFile
    const seen = new Map<string, number>()
    data.moves = data.moves.map((move) => {
      const count = (seen.get(move.id) ?? 0) + 1
      seen.set(move.id, count)
      const notes = stripMoveNotesHtml(move.notes)
      const next = notes === move.notes ? move : { ...move, notes }
      return count === 1 ? next : { ...next, id: `${move.id}~${count}` }
    })
    moveCache.set(key, data)
    return data
  } catch {
    return null
  }
}

export async function loadCoverage(): Promise<CoverageFile | null> {
  try {
    const res = await fetch(publicAssetUrl('data/coverage.json'))
    if (!res.ok) return null
    return (await res.json()) as CoverageFile
  } catch {
    return null
  }
}

export const MOVE_CATEGORIES: { id: MoveCategory; label: string; stealth: string }[] = [
  { id: 'normal', label: 'Normals', stealth: 'Set A' },
  { id: 'unique', label: 'Unique / Command', stealth: 'Set B' },
  { id: 'special', label: 'Specials', stealth: 'Set C' },
  { id: 'super', label: 'Supers / Rage / Overdrives', stealth: 'Set D' },
  { id: 'throw', label: 'Throws', stealth: 'Set E' },
]
