import type { MoveData } from './frameData'
import type { GameId, TrialStep } from '../engine/types'
import type { PlayerSide } from '../engine/sides'
import type { MartialArchetypeId, MoveVisualSpec } from '../stage/moveVisualMapper'

export const POSE_IDS = [
  'idle',
  'crouch_idle',
  'stand_light',
  'stand_medium',
  'stand_heavy',
  'crouch_light',
  'crouch_heavy',
  'crouch_low_sweep',
  'jump_air',
  'overhead',
  'fireball_proj',
  'dp_rising_aa',
  'command_grab_throw',
  'rush_dash_special',
  'super_flash',
  'hitstun',
  'blockstun',
  'knockdown',
] as const

export type PoseId = (typeof POSE_IDS)[number]

export type DefenderOutcome = 'hit' | 'block' | 'kd'

const BUTTON_STRENGTH: Record<GameId, { light: string[]; medium: string[]; heavy: string[] }> = {
  sf6: { light: ['LP', 'LK'], medium: ['MP', 'MK'], heavy: ['HP', 'HK'] },
  usf4: { light: ['LP', 'LK'], medium: ['MP', 'MK'], heavy: ['HP', 'HK'] },
  tekken8: { light: ['1'], medium: ['2', '3'], heavy: ['4'] },
  strive: { light: ['P'], medium: ['K', 'S'], heavy: ['H', 'D'] },
  cotw: { light: ['A', 'LP', 'LK'], medium: ['B'], heavy: ['C', 'D', 'HP', 'HK'] },
  '2xko': { light: ['L'], medium: ['M'], heavy: ['H'] },
  bbcf: { light: ['A'], medium: ['B'], heavy: ['C', 'D'] },
  mbtl: { light: ['A'], medium: ['B'], heavy: ['C', 'D'] },
  dbfz: { light: ['L'], medium: ['M'], heavy: ['H', 'S'] },
  umvc3: { light: ['L'], medium: ['M'], heavy: ['H', 'S'] },
  mk1: { light: ['1'], medium: ['2', '3'], heavy: ['4'] },
  tokon: { light: ['L'], medium: ['M'], heavy: ['H', 'U'] },
}

function hay(move: MoveData): string {
  return `${move.notation} ${move.name} ${move.notes ?? ''} ${move.guard ?? ''} ${move.active ?? ''}`
}

function isAir(move: MoveData, step?: TrialStep): boolean {
  if (step?.air === 'air') return true
  const n = move.notation.trim()
  return /^(j\.|j[a-z0-9]|jump)/i.test(n) || /\bjump\b/i.test(move.name) || /^j[.\s]/i.test(move.name)
}

function isCrouch(move: MoveData, gameId: GameId, step?: TrialStep): boolean {
  if (step?.stance === 'crouch') return true
  const n = move.notation.trim()
  if (/crouch/i.test(move.name) || /crouch/i.test(n)) return true
  if (gameId === 'mk1' && /^(d\+|d[1-4]\b)/i.test(n)) return true
  return /^2[a-z0-9]/i.test(n)
}

function hasButton(notation: string, name: string, id: string): boolean {
  const n = notation.toUpperCase().replace(/\s+/g, '')
  const label = name.toUpperCase()
  if (n === id || n.endsWith(id) || n.startsWith(id)) return true
  if (new RegExp(`(?:^|[^A-Z0-9])${id}(?:[^A-Z0-9]|$)`).test(n)) return true
  if (new RegExp(`(?:^|[^A-Z0-9])${id}(?:[^A-Z0-9]|$)`).test(label)) return true
  return false
}

function strengthOf(move: MoveData, gameId: GameId): 'light' | 'medium' | 'heavy' | null {
  const table = BUTTON_STRENGTH[gameId]
  const hit = (ids: string[]) => ids.some((id) => hasButton(move.notation, move.name, id))
  if (hit(table.heavy)) return 'heavy'
  if (hit(table.medium)) return 'medium'
  if (hit(table.light)) return 'light'
  return null
}

function isOverhead(move: MoveData, gameId: GameId): boolean {
  const text = hay(move)
  if (/\bOH\b/i.test(move.guard ?? '') || /overhead/i.test(text)) return true
  const sixM = /^6M\b/i.test(move.notation.trim())
  if (!sixM) return false
  if (gameId === 'dbfz' || gameId === 'umvc3' || gameId === 'tokon') return true
  if ((gameId === 'sf6' || gameId === 'strive' || gameId === '2xko') && /high/i.test(move.guard ?? '')) {
    return true
  }
  return false
}

export function classifyPose(move: MoveData, gameId: GameId, step?: TrialStep): PoseId {
  if (move.category === 'super') return 'super_flash'
  if (move.category === 'throw' || /^throw$/i.test(move.guard ?? '') || /\bthrow\b/i.test(hay(move))) {
    return 'command_grab_throw'
  }
  if (isAir(move, step)) return 'jump_air'
  const text = hay(move)
  if (
    /623/.test(move.notation) ||
    (gameId === 'mk1' && /\bDP\b/i.test(text)) ||
    /shoryu|uppercut|rising|dragon punch|\bewgf\b/i.test(text)
  ) {
    return 'dp_rising_aa'
  }
  if (
    /^p$/i.test((move.active ?? '').trim()) ||
    /projectile/i.test(move.active ?? '') ||
    /fireball|hadoken|hadou|shot|beam|kunai|projectile/i.test(text)
  ) {
    return 'fireball_proj'
  }
  if (step?.dash || /(^|[^0-9])66([^0-9]|$)/.test(move.notation) || /dash|rush|lunge/i.test(text)) {
    return 'rush_dash_special'
  }
  if (isOverhead(move, gameId)) return 'overhead'
  if (isCrouch(move, gameId, step)) {
    if (/low/i.test(move.guard ?? '') || /sweep/i.test(text)) return 'crouch_low_sweep'
    const strength = strengthOf(move, gameId)
    if (strength === 'light') return 'crouch_light'
    return 'crouch_heavy'
  }
  const strength = strengthOf(move, gameId)
  if (strength === 'light') return 'stand_light'
  if (strength === 'medium') return 'stand_medium'
  if (strength === 'heavy') return 'stand_heavy'
  if (move.category === 'special') return 'stand_heavy'
  return 'stand_medium'
}

const ARCHETYPE_POSE: Record<MartialArchetypeId, PoseId> = {
  stand_light: 'stand_light',
  stand_medium: 'stand_medium',
  stand_heavy: 'stand_heavy',
  crouch_light: 'crouch_light',
  crouch_medium: 'crouch_heavy',
  crouch_heavy: 'crouch_heavy',
  jump_light: 'jump_air',
  jump_medium: 'jump_air',
  jump_heavy: 'jump_air',
  crouch_sweep: 'crouch_low_sweep',
  low_poke: 'crouch_light',
  overhead: 'overhead',
  launcher: 'dp_rising_aa',
  anti_air_uppercut: 'dp_rising_aa',
  rising_dp: 'dp_rising_aa',
  fireball_projectile: 'fireball_proj',
  lunging_rush: 'rush_dash_special',
  rekka_flurry: 'stand_medium',
  spinning_kick: 'stand_heavy',
  command_grab: 'command_grab_throw',
  normal_throw: 'command_grab_throw',
  parry_armor: 'stand_medium',
  air_special: 'jump_air',
  heat_drive_burst: 'rush_dash_special',
  dash_step: 'rush_dash_special',
  dive_kick: 'jump_air',
  charge_special: 'stand_heavy',
  unique_command: 'stand_medium',
  teleport_warp: 'rush_dash_special',
  install_stance: 'stand_medium',
  counter_reversal: 'dp_rising_aa',
  ground_slam: 'crouch_heavy',
}

export function poseIdFromArchetype(archetypeId: MartialArchetypeId): PoseId {
  return ARCHETYPE_POSE[archetypeId]
}

export function poseIdFromSpec(spec: MoveVisualSpec): PoseId {
  if (spec.superFinisherArchetype) return 'super_flash'
  return poseIdFromArchetype(spec.archetypeId)
}

export function defenderPose(outcome: DefenderOutcome): PoseId {
  if (outcome === 'block') return 'blockstun'
  if (outcome === 'kd') return 'knockdown'
  return 'hitstun'
}

export function facingSign(side: PlayerSide): 1 | -1 {
  return side === 'p2' ? -1 : 1
}

export function contactStrength(pose: PoseId): 'light' | 'medium' | 'heavy' {
  if (pose === 'stand_light' || pose === 'crouch_light') return 'light'
  if (pose === 'stand_heavy' || pose === 'crouch_heavy' || pose === 'crouch_low_sweep' || pose === 'super_flash') {
    return 'heavy'
  }
  return 'medium'
}
