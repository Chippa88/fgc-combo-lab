import { GAME_IDS, type GameId } from '../engine/types'
import { allLegendaryTracks } from '../data/legendaryTracks'
import { loadCoverage, loadRoster } from '../data/frameData'
import { catalogTotals } from '../data/movedex'
import type { LeaderboardEntry } from './leaderboard'
import {
  loadDailyStreak,
  type ControllerType,
  type MasteryEntryType,
  type MasteryState,
} from './mastery'

export interface StatFilters {
  gameId: GameId | 'all'
  characterId: string | 'all'
  category: MasteryEntryType | 'all'
  controller: ControllerType | 'all'
}

export interface AbilityStats {
  perfectRate: number
  legendaryClears: number
  godlikeClears: number
  fastestBossRushMs: number | null
  cleanInputPrecision: number
}

export interface HardWorkStats {
  lifetimeAttempts: number
  moveDexCleared: number
  moveDexTotal: number
  dailyStreak: number
  charactersFullyCleared: number
}

function filteredRecords(mastery: MasteryState, filters: StatFilters) {
  return Object.values(mastery).filter((row) => {
    if (filters.gameId !== 'all' && row.gameId !== filters.gameId) return false
    if (filters.characterId !== 'all' && row.characterId !== filters.characterId) return false
    if (filters.category !== 'all' && row.entryType !== filters.category) return false
    if (filters.controller !== 'all' && row.controllerType !== filters.controller) return false
    return true
  })
}

export async function computeAbility(
  mastery: MasteryState,
  runs: LeaderboardEntry[],
  filters: StatFilters,
): Promise<AbilityStats> {
  const rows = filteredRecords(mastery, filters)
  const clears = rows.reduce((n, r) => n + r.clears, 0)
  const perfect = rows.reduce((n, r) => n + r.perfectClears, 0)
  const legendary = allLegendaryTracks()
  const legendaryClears = legendary.filter((track) => {
    if (filters.gameId !== 'all' && track.gameId !== filters.gameId) return false
    if (filters.characterId !== 'all' && track.characterId !== filters.characterId) return false
    const rec = mastery[`${track.gameId}:${track.characterId}:legendary:${track.id}`]
    return (rec?.clears ?? 0) > 0
  }).length
  const godlikeClears = legendary.filter((track) => {
    if (track.tier !== 'Godlike') return false
    if (filters.gameId !== 'all' && track.gameId !== filters.gameId) return false
    if (filters.characterId !== 'all' && track.characterId !== filters.characterId) return false
    const rec = mastery[`${track.gameId}:${track.characterId}:legendary:${track.id}`]
    return (rec?.clears ?? 0) > 0
  }).length
  const timed = runs.filter((r) => r.metric === 'time')
  const fastest = timed.length ? Math.min(...timed.map((r) => r.timeMs)) : null
  return {
    perfectRate: clears > 0 ? Math.round((perfect / clears) * 100) : 0,
    legendaryClears,
    godlikeClears,
    fastestBossRushMs: fastest,
    cleanInputPrecision: clears > 0 ? Math.round((perfect / clears) * 100) : 0,
  }
}

export async function computeHardWork(
  mastery: MasteryState,
  filters: StatFilters,
): Promise<HardWorkStats> {
  const rows = filteredRecords(mastery, filters)
  const coverage = await loadCoverage()
  const totals = catalogTotals(coverage)
  let moveDexTotal = totals.moves + totals.bnbs + totals.legendary
  if (filters.gameId !== 'all') {
    const roster = await loadRoster(filters.gameId)
    const moves = coverage?.games[filters.gameId]?.moves ?? 0
    moveDexTotal = moves + rows.filter((r) => r.entryType !== 'move').length
    if (roster && filters.characterId !== 'all') {
      const character = roster.characters.find((c) => c.id === filters.characterId)
      moveDexTotal = (character?.moveCount ?? 0)
    }
  }
  const cleared = rows.filter((r) => r.clears > 0).length
  const byCharacter = new Map<string, { total: number; cleared: number }>()
  for (const gameId of GAME_IDS) {
    if (filters.gameId !== 'all' && filters.gameId !== gameId) continue
    const roster = await loadRoster(gameId)
    for (const character of roster?.characters ?? []) {
      if (filters.characterId !== 'all' && filters.characterId !== character.id) continue
      const recs = Object.values(mastery).filter(
        (r) => r.gameId === gameId && r.characterId === character.id && r.entryType === 'move',
      )
      const clearedMoves = recs.filter((r) => r.clears > 0).length
      byCharacter.set(`${gameId}:${character.id}`, {
        total: character.moveCount,
        cleared: clearedMoves,
      })
    }
  }
  let charactersFullyCleared = 0
  for (const row of byCharacter.values()) {
    if (row.total > 0 && row.cleared >= row.total) charactersFullyCleared += 1
  }
  return {
    lifetimeAttempts: rows.reduce((n, r) => n + r.attempts, 0),
    moveDexCleared: cleared,
    moveDexTotal,
    dailyStreak: loadDailyStreak().streak,
    charactersFullyCleared,
  }
}

export function flexCardText(args: {
  tag: string
  controller: string
  ability: AbilityStats
  hardWork: HardWorkStats
}): string {
  return [
    `FGC Combo Lab · ${args.tag} · ${args.controller}`,
    `Ability: ${args.ability.perfectRate}% Frame-Clean · ${args.ability.legendaryClears} Legendary · ${args.ability.godlikeClears} Godlike`,
    `Hard Work: ${args.hardWork.lifetimeAttempts} reps · Move-Dex ${args.hardWork.moveDexCleared}/${args.hardWork.moveDexTotal} · Daily streak ${args.hardWork.dailyStreak}`,
    `Characters at 100% ★ Clear: ${args.hardWork.charactersFullyCleared}`,
  ].join('\n')
}
