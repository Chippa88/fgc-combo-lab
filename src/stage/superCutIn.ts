import type { GameId } from '../engine/types'
import type { MoveVisualSpec } from './moveVisualMapper'

export type CutInMode = 'full' | 'fast' | 'stealth'
export type CutInLevel = 1 | 3

export const CUTIN_FULL_FRAMES = 48
export const CUTIN_FAST_FRAMES = 12

const LVL3_BANNERS: Record<GameId, string> = {
  sf6: 'CRITICAL ART',
  usf4: 'ULTRA COMBO',
  tekken8: 'RAGE ART',
  strive: 'OVERDRIVE',
  cotw: 'REV ACCELERATOR',
  '2xko': 'SUPER',
  bbcf: 'ASTRAL HEAT',
  mbtl: 'INFINITE WORTH',
  dbfz: 'METEOR SUPER',
  umvc3: 'LEVEL 3 HYPER',
  mk1: 'FATAL BLOW',
  tokon: 'ASSEMBLE SUPER',
}

const LVL1_BANNERS: Record<GameId, string> = {
  sf6: 'SUPER ART',
  usf4: 'SUPER COMBO',
  tekken8: 'HEAT BURST',
  strive: 'OVERDRIVE',
  cotw: 'REV BLOW',
  '2xko': 'SUPER',
  bbcf: 'ARC DRIVE',
  mbtl: 'ARCANE DRIVE',
  dbfz: 'SUPER',
  umvc3: 'HYPER COMBO',
  mk1: 'KAMEO',
  tokon: 'SUPER',
}

export function cutInBanner(gameId: GameId, level: CutInLevel): string {
  return level === 3 ? LVL3_BANNERS[gameId] : LVL1_BANNERS[gameId]
}

export function cutInLevelForLabel(notation = '', name = ''): CutInLevel | null {
  const text = `${notation} ${name}`
  if (/236236|214214|critical art|rage art|infinite worth|ultra combo|astral|meteor|level 3|lvl ?3/i.test(text)) {
    return 3
  }
  if (/drive impact|\bDI\b|heat burst|super|overdrive|arc drive|critical/i.test(text)) return 1
  return null
}

export function cutInLevelForSpec(spec: MoveVisualSpec, notation = '', name = ''): CutInLevel | null {
  const text = `${notation} ${name} ${spec.superFinisherArchetype ?? ''} ${spec.archetypeId}`
  if (spec.superFinisherArchetype) {
    if (
      spec.superFinisherArchetype === 'super_cinematic_strike' ||
      /236236|214214|critical art|rage art|infinite worth|ultra combo|astral|meteor|level 3|lvl ?3/i.test(text)
    ) {
      return 3
    }
    return 1
  }
  if (spec.archetypeId === 'heat_drive_burst' || /drive impact|\bDI\b|heat burst/i.test(text)) return 1
  return null
}

export function cutInDuration(mode: CutInMode): number {
  if (mode === 'stealth') return 0
  if (mode === 'fast') return CUTIN_FAST_FRAMES
  return CUTIN_FULL_FRAMES
}

export interface CutInStage {
  stage: 1 | 2 | 3 | 4
  backdrop: number
  slide: number
  petals: number
  banner: number
}

export function cutInStageAt(frame: number, duration: number): CutInStage | null {
  if (duration <= 0 || frame < 0 || frame >= duration) return null
  const t = frame / duration
  const stage = t < 0.2 ? 1 : t < 0.5 ? 2 : t < 0.78 ? 3 : 4
  return {
    stage,
    backdrop: 0.85,
    slide: Math.min(1, Math.max(0, (t - 0.12) / 0.28)),
    petals: Math.min(1, Math.max(0, (t - 0.4) / 0.3)),
    banner: Math.min(1, Math.max(0, (t - 0.55) / 0.2)),
  }
}
