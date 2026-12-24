import { GAME_IDS, type GameId } from '../engine/types'
import { allBnbTracks, bnbTracksFor } from './bnbTracks'
import { loadCharacterMoves, loadCoverage, loadRoster, type CoverageFile, type MoveCategory, type MoveData } from './frameData'
import { GAMES } from './games'
import { allLegendaryTracks, legendaryTracksFor } from './legendaryTracks'
import {
  masteryKey,
  masteryStatus,
  recordRates,
  type MasteryEntryType,
  type MasteryState,
  type MasteryStatus,
} from '../storage/mastery'

export type MoveDexCategory = 'normal' | 'special' | 'super' | 'bnb' | 'legendary'

export interface MoveDexEntry {
  gameId: GameId
  characterId: string
  characterName: string
  entryId: string
  entryType: MasteryEntryType
  name: string
  notation: string
  category: MoveDexCategory
  move?: MoveData
}

export interface GameDexProgress {
  gameId: GameId
  name: string
  shortName: string
  characters: number
  total: number
  cleared: number
  perfect: number
}

export interface CharacterDexProgress {
  gameId: GameId
  characterId: string
  characterName: string
  total: number
  cleared: number
  perfect: number
  consistency: number
  perfectRate: number
}

export const MOVEDEX_CATEGORIES: { id: MoveDexCategory | 'all'; label: string; stealth: string }[] = [
  { id: 'all', label: 'All', stealth: 'All' },
  { id: 'normal', label: 'Normals', stealth: 'Set A' },
  { id: 'special', label: 'Specials', stealth: 'Set C' },
  { id: 'super', label: 'Supers', stealth: 'Set D' },
  { id: 'bnb', label: 'BnBs', stealth: 'Drill set' },
  { id: 'legendary', label: 'Legendary', stealth: 'Advanced' },
]

export function mapMoveCategory(category: MoveCategory): MoveDexCategory {
  if (category === 'special') return 'special'
  if (category === 'super') return 'super'
  return 'normal'
}

export function catalogTotals(coverage: CoverageFile | null): {
  characters: number
  moves: number
  bnbs: number
  legendary: number
} {
  const games = coverage?.games ?? {}
  let characters = 0
  let moves = 0
  for (const id of GAME_IDS) {
    characters += games[id]?.characters ?? 0
    moves += games[id]?.moves ?? 0
  }
  return {
    characters,
    moves,
    bnbs: allBnbTracks().length,
    legendary: allLegendaryTracks().length,
  }
}

export async function loadGameProgress(
  mastery: MasteryState,
): Promise<GameDexProgress[]> {
  const coverage = await loadCoverage()
  const rows: GameDexProgress[] = []
  for (const game of GAMES) {
    const moveTotal = coverage?.games[game.id]?.moves ?? 0
    const extras = bnbTracksFor(game.id).length + legendaryTracksFor(game.id).length
    const total = moveTotal + extras
    let cleared = 0
    let perfect = 0
    for (const record of Object.values(mastery)) {
      if (record.gameId !== game.id) continue
      if (record.clears > 0) cleared += 1
      if (record.perfectClears > 0) perfect += 1
    }
    rows.push({
      gameId: game.id,
      name: game.name,
      shortName: game.shortName,
      characters: coverage?.games[game.id]?.characters ?? 0,
      total,
      cleared: Math.min(cleared, total),
      perfect: Math.min(perfect, total),
    })
  }
  return rows
}

export async function loadCharacterProgress(
  gameId: GameId,
  mastery: MasteryState,
): Promise<CharacterDexProgress[]> {
  const roster = await loadRoster(gameId)
  if (!roster) return []
  const extrasByChar = new Map<string, number>()
  for (const track of bnbTracksFor(gameId)) {
    extrasByChar.set(track.characterId, (extrasByChar.get(track.characterId) ?? 0) + 1)
  }
  for (const track of legendaryTracksFor(gameId)) {
    extrasByChar.set(track.characterId, (extrasByChar.get(track.characterId) ?? 0) + 1)
  }
  return roster.characters.map((character) => {
    const total = character.moveCount + (extrasByChar.get(character.id) ?? 0)
    let cleared = 0
    let perfect = 0
    let attempts = 0
    let clears = 0
    let perfectClears = 0
    for (const record of Object.values(mastery)) {
      if (record.gameId !== gameId || record.characterId !== character.id) continue
      attempts += record.attempts
      clears += record.clears
      perfectClears += record.perfectClears
      if (record.clears > 0) cleared += 1
      if (record.perfectClears > 0) perfect += 1
    }
    return {
      gameId,
      characterId: character.id,
      characterName: character.name,
      total,
      cleared,
      perfect,
      consistency: attempts > 0 ? Math.round((clears / attempts) * 100) : 0,
      perfectRate: clears > 0 ? Math.round((perfectClears / clears) * 100) : 0,
    }
  })
}

export async function loadCharacterEntries(
  gameId: GameId,
  characterId: string,
  characterName: string,
): Promise<MoveDexEntry[]> {
  const file = await loadCharacterMoves(gameId, characterId)
  const entries: MoveDexEntry[] = (file?.moves ?? []).map((move) => ({
    gameId,
    characterId,
    characterName,
    entryId: move.id,
    entryType: 'move',
    name: move.name,
    notation: move.notation,
    category: mapMoveCategory(move.category),
    move,
  }))
  for (const track of bnbTracksFor(gameId).filter((t) => t.characterId === characterId)) {
    entries.push({
      gameId,
      characterId,
      characterName,
      entryId: track.trialId,
      entryType: 'bnb',
      name: track.name,
      notation: track.summary,
      category: 'bnb',
    })
  }
  for (const track of legendaryTracksFor(gameId).filter((t) => t.characterId === characterId)) {
    entries.push({
      gameId,
      characterId,
      characterName,
      entryId: track.id,
      entryType: 'legendary',
      name: track.name,
      notation: track.summary,
      category: 'legendary',
    })
  }
  return entries
}

export function entryRecord(mastery: MasteryState, entry: MoveDexEntry) {
  return mastery[masteryKey(entry.gameId, entry.characterId, entry.entryType, entry.entryId)]
}

export function entryStatus(mastery: MasteryState, entry: MoveDexEntry): MasteryStatus {
  return masteryStatus(entryRecord(mastery, entry))
}

export function entryRates(mastery: MasteryState, entry: MoveDexEntry) {
  return recordRates(entryRecord(mastery, entry))
}

export function pct(part: number, total: number): number {
  if (total <= 0) return 0
  return Math.round((part / total) * 100)
}
