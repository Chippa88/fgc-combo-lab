import type { PoseId } from '../data/movePose'
import type { MartialArchetypeId, SuperFinisherArchetype } from './moveVisualMapper'
import type { AttackPhaseName } from '../ui/fighterRig'

export const OC_SPRITE_IDS = [
  'idle_stance',
  'idle_guard',
  'crouch',
  'walk_forward',
  'dash_forward',
  'dash_back',
  'jump',
  'block',
  'stand_jab',
  'stand_straight',
  'heavy_punch',
  'crouch_kick',
  'sweep',
  'high_kick',
  'uppercut',
  'axe_kick',
  'palm_thrust',
  'grab_reach',
  'air_side_kick',
  'overhead_dive',
  'knee_strike',
  'double_palm_push',
  'hitstun',
  'straight_punch',
] as const

export type OcSpriteId = (typeof OC_SPRITE_IDS)[number]

export const OC_SPRITE_FILES: Record<OcSpriteId, string> = {
  idle_stance: 'assets/oc/sprites/idle_stance.webp',
  idle_guard: 'assets/oc/sprites/idle_guard.webp',
  crouch: 'assets/oc/sprites/crouch.webp',
  walk_forward: 'assets/oc/sprites/walk_forward.webp',
  dash_forward: 'assets/oc/sprites/dash_forward.webp',
  dash_back: 'assets/oc/sprites/dash_back.webp',
  jump: 'assets/oc/sprites/jump.webp',
  block: 'assets/oc/sprites/block.webp',
  stand_jab: 'assets/oc/sprites/stand_jab.webp',
  stand_straight: 'assets/oc/sprites/stand_straight.webp',
  heavy_punch: 'assets/oc/sprites/heavy_punch.webp',
  crouch_kick: 'assets/oc/sprites/crouch_kick.webp',
  sweep: 'assets/oc/sprites/sweep.webp',
  high_kick: 'assets/oc/sprites/high_kick.webp',
  uppercut: 'assets/oc/sprites/uppercut.webp',
  axe_kick: 'assets/oc/sprites/axe_kick.webp',
  palm_thrust: 'assets/oc/sprites/palm_thrust.webp',
  grab_reach: 'assets/oc/sprites/grab_reach.webp',
  air_side_kick: 'assets/oc/sprites/air_side_kick.webp',
  overhead_dive: 'assets/oc/sprites/overhead_dive.webp',
  knee_strike: 'assets/oc/sprites/knee_strike.webp',
  double_palm_push: 'assets/oc/sprites/double_palm_push.webp',
  hitstun: 'assets/oc/sprites/hitstun.webp',
  straight_punch: 'assets/oc/sprites/straight_punch.webp',
}

export const IDLE_SPRITE_HEIGHT = 329
export const FLOOR_Y_RATIO = 0.82

const ARCHETYPE_SPRITE: Record<MartialArchetypeId, OcSpriteId> = {
  stand_light: 'stand_jab',
  stand_medium: 'stand_straight',
  stand_heavy: 'heavy_punch',
  crouch_light: 'crouch_kick',
  crouch_medium: 'crouch_kick',
  crouch_heavy: 'sweep',
  jump_light: 'jump',
  jump_medium: 'air_side_kick',
  jump_heavy: 'overhead_dive',
  crouch_sweep: 'sweep',
  low_poke: 'crouch_kick',
  overhead: 'axe_kick',
  launcher: 'knee_strike',
  anti_air_uppercut: 'uppercut',
  rising_dp: 'uppercut',
  fireball_projectile: 'palm_thrust',
  lunging_rush: 'dash_forward',
  rekka_flurry: 'straight_punch',
  spinning_kick: 'high_kick',
  command_grab: 'grab_reach',
  normal_throw: 'grab_reach',
  parry_armor: 'idle_guard',
  air_special: 'air_side_kick',
  heat_drive_burst: 'double_palm_push',
  dash_step: 'dash_forward',
  dive_kick: 'overhead_dive',
  charge_special: 'palm_thrust',
  unique_command: 'stand_straight',
  teleport_warp: 'dash_forward',
  install_stance: 'idle_guard',
  counter_reversal: 'uppercut',
  ground_slam: 'heavy_punch',
}

const POSE_SPRITE: Record<PoseId, OcSpriteId> = {
  idle: 'idle_stance',
  crouch_idle: 'crouch',
  stand_light: 'stand_jab',
  stand_medium: 'stand_straight',
  stand_heavy: 'heavy_punch',
  crouch_light: 'crouch_kick',
  crouch_heavy: 'crouch_kick',
  crouch_low_sweep: 'sweep',
  jump_air: 'jump',
  overhead: 'axe_kick',
  fireball_proj: 'palm_thrust',
  dp_rising_aa: 'uppercut',
  command_grab_throw: 'grab_reach',
  rush_dash_special: 'dash_forward',
  super_flash: 'heavy_punch',
  hitstun: 'hitstun',
  blockstun: 'block',
  knockdown: 'hitstun',
}

const SUPER_SPRITE: Record<SuperFinisherArchetype, OcSpriteId> = {
  super_rush_flurry: 'straight_punch',
  super_beam_pillar: 'palm_thrust',
  super_cinematic_strike: 'heavy_punch',
  super_rising_launcher: 'uppercut',
  super_trap_aoe: 'double_palm_push',
}

const AIRBORNE_SPRITES = new Set<OcSpriteId>([
  'jump',
  'air_side_kick',
  'overhead_dive',
  'uppercut',
  'knee_strike',
])

const DASH_SPRITES = new Set<OcSpriteId>(['dash_forward', 'walk_forward', 'dash_back'])

export interface SpriteSelectInput {
  poseId: PoseId
  archetypeId?: MartialArchetypeId | null
  superFinisher?: SuperFinisherArchetype | null
  airborne?: boolean
  blocking?: boolean
  crouching?: boolean
  walkingForward?: boolean
  walkingBack?: boolean
  hitstun?: boolean
}

export function spriteForArchetype(archetypeId: MartialArchetypeId): OcSpriteId {
  return ARCHETYPE_SPRITE[archetypeId]
}

export function spriteForPose(poseId: PoseId): OcSpriteId {
  return POSE_SPRITE[poseId]
}

export function selectOcSprite(input: SpriteSelectInput): OcSpriteId {
  if (input.hitstun) return 'hitstun'
  if (input.blocking) return 'block'
  if (input.superFinisher) return SUPER_SPRITE[input.superFinisher]
  if (input.archetypeId) return ARCHETYPE_SPRITE[input.archetypeId]
  if (input.airborne) return input.poseId === 'jump_air' ? 'jump' : spriteForPose(input.poseId)
  if (input.crouching && (input.poseId === 'idle' || input.poseId === 'crouch_idle')) return 'crouch'
  if (input.walkingBack) return 'dash_back'
  if (input.walkingForward) return 'walk_forward'
  return spriteForPose(input.poseId)
}

export interface SpriteJuice {
  breath: number
  offsetX: number
  lift: number
  shakeX: number
  airborne: boolean
}

export function spriteJuice(opts: {
  sprite: OcSpriteId
  frame: number
  phase: AttackPhaseName
  facing: number
  hitstop: boolean
  reducedMotion?: boolean
}): SpriteJuice {
  const airborne = AIRBORNE_SPRITES.has(opts.sprite)
  const idle = opts.sprite === 'idle_stance' || opts.sprite === 'idle_guard' || opts.sprite === 'crouch'
  const breath =
    idle && !opts.reducedMotion ? 1 + Math.sin(opts.frame / 14) * 0.014 : 1
  let offsetX = 0
  if (DASH_SPRITES.has(opts.sprite)) {
    offsetX = opts.facing * (opts.sprite === 'dash_back' ? -14 : 12)
  } else if (opts.phase === 'active') {
    offsetX = opts.facing * 8
  } else if (opts.phase === 'startup') {
    offsetX = opts.facing * -4
  }
  let lift = 0
  if (airborne) {
    const peak = opts.sprite === 'uppercut' || opts.sprite === 'knee_strike' ? 56 : 42
    const t = opts.phase === 'startup' ? 0.45 : opts.phase === 'recovery' ? 0.35 : 1
    lift = peak * t
  }
  const shakeX = opts.hitstop && !opts.reducedMotion ? ((opts.frame & 1) === 0 ? 1.5 : -1.5) : 0
  return { breath, offsetX, lift, shakeX, airborne }
}

export function stageFloorY(canvasHeight: number, bottomReserve = 0): number {
  const specFloor = canvasHeight * FLOOR_Y_RATIO
  if (bottomReserve <= 0) return specFloor
  return Math.min(specFloor, canvasHeight - bottomReserve)
}

export function spriteDrawSize(
  image: { width: number; height: number },
  stageScale: number,
): { width: number; height: number } {
  const unit = (168 * stageScale) / IDLE_SPRITE_HEIGHT
  return { width: image.width * unit, height: image.height * unit }
}
