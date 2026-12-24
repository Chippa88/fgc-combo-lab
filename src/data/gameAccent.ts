import type { GameId } from '../engine/types'

export const GAME_ACCENT: Record<GameId, string> = {
  sf6: '#3DDC97',
  tekken8: '#22D3EE',
  strive: '#E11D48',
  cotw: '#EAB308',
  '2xko': '#A3E635',
  bbcf: '#818CF8',
  mbtl: '#F472B6',
  dbfz: '#FB923C',
  umvc3: '#F43F5E',
  usf4: '#38BDF8',
  mk1: '#F97316',
  tokon: '#C084FC',
}

export function gameAccent(id: GameId): string {
  return GAME_ACCENT[id] ?? '#A8B0C2'
}
