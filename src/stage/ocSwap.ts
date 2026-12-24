import type { MartialArchetypeId } from './moveVisualMapper'
import type { PoseId } from '../data/movePose'
import type { AttackPhaseName } from '../ui/fighterRig'

export const OC_SWAP_PART_IDS = [
  'palm_strike_forearm',
  'grab_forearm',
  'uppercut_forearm',
  'back_guard_arm',
  'extended_kick_shin',
  'heel_axe_kick_shin',
  'head_shout',
  'head_hitstun',
] as const

export type OcSwapPartId = (typeof OC_SWAP_PART_IDS)[number]

export type OcForearmPart = 'forearm_punch' | 'palm_strike_forearm' | 'grab_forearm' | 'uppercut_forearm'
export type OcShinPart = 'shin_front' | 'extended_kick_shin' | 'heel_axe_kick_shin'
export type OcHeadPart = 'head' | 'head_shout' | 'head_hitstun'
export type OcBackArmPart = 'arm_guard' | 'back_guard_arm'

export interface OcSwapSelection {
  forearm: OcForearmPart
  shin: OcShinPart
  head: OcHeadPart
  backArm: OcBackArmPart
}

export const DEFAULT_OC_SWAPS: OcSwapSelection = {
  forearm: 'forearm_punch',
  shin: 'shin_front',
  head: 'head',
  backArm: 'back_guard_arm',
}

export interface OcSwapContext {
  poseId: PoseId
  archetypeId?: MartialArchetypeId | null
  phase?: AttackPhaseName
  trialStatus?: string | null
  hitFlash?: 'hit' | 'block' | null
  airborne?: boolean
}

const PALM_ARCHETYPES = new Set<MartialArchetypeId>([
  'parry_armor',
  'fireball_projectile',
  'install_stance',
  'charge_special',
  'heat_drive_burst',
])

const GRAB_ARCHETYPES = new Set<MartialArchetypeId>(['command_grab', 'normal_throw', 'ground_slam'])

const UPPERCUT_ARCHETYPES = new Set<MartialArchetypeId>([
  'anti_air_uppercut',
  'rising_dp',
  'launcher',
  'counter_reversal',
])

const KICK_ARCHETYPES = new Set<MartialArchetypeId>([
  'crouch_medium',
  'crouch_heavy',
  'crouch_sweep',
  'low_poke',
  'spinning_kick',
  'dive_kick',
  'jump_medium',
  'jump_heavy',
  'air_special',
])

const AXE_ARCHETYPES = new Set<MartialArchetypeId>(['overhead'])

const SHOUT_ARCHETYPES = new Set<MartialArchetypeId>([
  'stand_medium',
  'stand_heavy',
  'crouch_heavy',
  'crouch_sweep',
  'overhead',
  'launcher',
  'anti_air_uppercut',
  'rising_dp',
  'fireball_projectile',
  'lunging_rush',
  'rekka_flurry',
  'spinning_kick',
  'parry_armor',
  'heat_drive_burst',
  'dive_kick',
  'charge_special',
  'unique_command',
  'install_stance',
  'counter_reversal',
  'ground_slam',
  'jump_heavy',
])

const SHOUT_POSES = new Set<PoseId>([
  'stand_medium',
  'stand_heavy',
  'crouch_heavy',
  'crouch_low_sweep',
  'overhead',
  'fireball_proj',
  'dp_rising_aa',
  'rush_dash_special',
  'super_flash',
])

function forearmFor(ctx: OcSwapContext): OcForearmPart {
  const archetype = ctx.archetypeId
  if (archetype && PALM_ARCHETYPES.has(archetype)) return 'palm_strike_forearm'
  if (archetype && GRAB_ARCHETYPES.has(archetype)) return 'grab_forearm'
  if (archetype && UPPERCUT_ARCHETYPES.has(archetype)) return 'uppercut_forearm'
  if (ctx.poseId === 'fireball_proj') return 'palm_strike_forearm'
  if (ctx.poseId === 'command_grab_throw') return 'grab_forearm'
  if (ctx.poseId === 'dp_rising_aa') return 'uppercut_forearm'
  return 'forearm_punch'
}

function shinFor(ctx: OcSwapContext): OcShinPart {
  const archetype = ctx.archetypeId
  if (archetype && AXE_ARCHETYPES.has(archetype)) return 'heel_axe_kick_shin'
  if (archetype && KICK_ARCHETYPES.has(archetype)) return 'extended_kick_shin'
  if (ctx.poseId === 'overhead') return 'heel_axe_kick_shin'
  if (
    ctx.poseId === 'crouch_light' ||
    ctx.poseId === 'crouch_heavy' ||
    ctx.poseId === 'crouch_low_sweep' ||
    (ctx.poseId === 'jump_air' && ctx.airborne)
  ) {
    return 'extended_kick_shin'
  }
  return 'shin_front'
}

function headFor(ctx: OcSwapContext): OcHeadPart {
  if (ctx.trialStatus === 'fail' || ctx.poseId === 'hitstun' || ctx.poseId === 'blockstun' || ctx.poseId === 'knockdown') {
    return 'head_hitstun'
  }
  if (ctx.hitFlash === 'block' && (ctx.phase === 'recovery' || ctx.phase === 'idle')) return 'head_hitstun'
  if (ctx.phase === 'recovery' && (ctx.trialStatus === 'fail' || ctx.hitFlash === 'block')) return 'head_hitstun'
  if (ctx.archetypeId && SHOUT_ARCHETYPES.has(ctx.archetypeId) && ctx.phase !== 'idle') return 'head_shout'
  if (SHOUT_POSES.has(ctx.poseId) && ctx.phase !== 'idle') return 'head_shout'
  return 'head'
}

export function selectOcSwaps(ctx: OcSwapContext): OcSwapSelection {
  const idleLike = ctx.poseId === 'idle' || ctx.poseId === 'crouch_idle' || ctx.phase === 'idle'
  return {
    forearm: idleLike && ctx.trialStatus !== 'fail' ? 'forearm_punch' : forearmFor(ctx),
    shin: idleLike ? 'shin_front' : shinFor(ctx),
    head: headFor(ctx),
    backArm: 'back_guard_arm',
  }
}
