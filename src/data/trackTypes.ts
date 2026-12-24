import type { GameId, LegendaryTier, TrackKind } from '../engine/types'

export interface MoveHint {
  notation: string
  name?: string
}

export interface TrackStepHint extends MoveHint {
  id: string
}

export type TrialTier = 'bronze' | 'silver' | 'gold' | 'master'

export interface TrialMetaFields {
  tier?: TrialTier
  role?: string
  patchVersion?: string
  sourceUrl?: string
}

export interface BnbTrackEntry extends TrialMetaFields {
  rank: number
  gameId: GameId
  characterId: string
  characterName: string
  trialId: string
  name: string
  summary: string
  steps: TrackStepHint[]
}

export interface LegendaryTrackEntry {
  id: string
  gameId: GameId
  characterId: string
  characterName: string
  name: string
  tier: LegendaryTier
  summary: string
  originNote: string
  youtubeQuery: string
  steps: TrackStepHint[]
  role?: string
  patchVersion?: string
  sourceUrl?: string
  trialTier?: TrialTier
}

export interface ResolvedTrackTrial {
  kind: TrackKind
  gameId: GameId
  characterId: string
  characterName: string
  trialId: string
  unresolved: string[]
}

export const REHEARSAL_REP_TARGET = 5

export const GAME_WIKI_SOURCE: Record<GameId, string> = {
  sf6: 'SuperCombo Wiki SF6_FrameData',
  tekken8: 'TekkenDocs roster + Wavu Wiki Move cargo',
  strive: 'Dustloop Wiki MoveData_GGST',
  cotw: 'Dream Cancel Wiki MoveData_COTW',
  '2xko': '2XKO Wiki FrameData / MoveInfo',
  bbcf: 'Dustloop Wiki MoveData_BBCF',
  mbtl: 'Mizuumi Wiki MBTL_MoveData',
  dbfz: 'Dustloop Wiki MoveData_DBFZ',
  umvc3: 'SuperCombo Wiki UMVC3 MoveData',
  usf4: 'SuperCombo Wiki Ultra Street Fighter IV frame data',
  mk1: 'SuperCombo Wiki MK1_FrameData',
  tokon: 'Dustloop Wiki MoveData_MTFS',
}

export function youtubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
}

export function hint(id: string, notation: string, name?: string): TrackStepHint {
  return { id, notation, name }
}
