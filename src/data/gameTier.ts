import type { GameId } from '../engine/types'

export const FLAGSHIP_GAME_IDS = ['sf6', 'tekken8', 'strive'] as const
export type FlagshipGameId = (typeof FLAGSHIP_GAME_IDS)[number]
export type GameSupportTier = 'flagship' | 'beta'

export function isFlagshipGame(gameId: GameId): gameId is FlagshipGameId {
  return (FLAGSHIP_GAME_IDS as readonly string[]).includes(gameId)
}

export function gameSupportTier(gameId: GameId): GameSupportTier {
  return isFlagshipGame(gameId) ? 'flagship' : 'beta'
}

export function gameSupportBadge(gameId: GameId, stealth = false): string {
  if (stealth) return isFlagshipGame(gameId) ? 'Catalog A' : 'Catalog B'
  return isFlagshipGame(gameId) ? 'Tier 1 Flagship' : 'Tier 2 Beta (Move-Dex + Custom Lab)'
}
