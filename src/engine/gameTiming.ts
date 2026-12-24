import type { GameId, Leniency, LenienceWindows } from './types'
import { LENIENCY } from './leniency'

export interface GameTimingTable {
  gameId: GameId
  cancelMax: number
  linkMax: number
}

/** Standard-leniency cancel/link windows. Other leniency tiers scale from these. */
export const GAME_TIMING: Record<GameId, GameTimingTable> = {
  sf6: { gameId: 'sf6', cancelMax: 18, linkMax: 14 },
  tekken8: { gameId: 'tekken8', cancelMax: 16, linkMax: 12 },
  strive: { gameId: 'strive', cancelMax: 20, linkMax: 15 },
  cotw: { gameId: 'cotw', cancelMax: 18, linkMax: 14 },
  '2xko': { gameId: '2xko', cancelMax: 18, linkMax: 13 },
  bbcf: { gameId: 'bbcf', cancelMax: 22, linkMax: 16 },
  mbtl: { gameId: 'mbtl', cancelMax: 21, linkMax: 16 },
  dbfz: { gameId: 'dbfz', cancelMax: 20, linkMax: 15 },
  umvc3: { gameId: 'umvc3', cancelMax: 19, linkMax: 14 },
  usf4: { gameId: 'usf4', cancelMax: 17, linkMax: 13 },
  mk1: { gameId: 'mk1', cancelMax: 19, linkMax: 15 },
  tokon: { gameId: 'tokon', cancelMax: 19, linkMax: 14 },
}

const LENIENCY_SCALE: Record<Leniency, { cancel: number; link: number }> = {
  strict: { cancel: 14 / 22, link: 12 / 18 },
  standard: { cancel: 1, link: 1 },
  relaxed: { cancel: 36 / 22, link: 30 / 18 },
}

export function gameTimingWindows(gameId: GameId, leniency: Leniency): LenienceWindows {
  const base = LENIENCY[leniency]
  const table = GAME_TIMING[gameId]
  const scale = LENIENCY_SCALE[leniency]
  return {
    ...base,
    cancelMax: Math.max(8, Math.round(table.cancelMax * scale.cancel)),
    linkMax: Math.max(6, Math.round(table.linkMax * scale.link)),
  }
}
