import rigManifest from './rigManifest.json'

export const MASCOT_STATES = [
  'idle',
  'hit_light',
  'hit_heavy',
  'block',
  'juggle',
  'knockdown',
  'perfect',
  'whiff',
] as const

export type MascotState = (typeof MASCOT_STATES)[number]

export interface MascotSprite {
  file: string
  width: number
  height: number
  anchorBottomCenter: [number, number]
  pendulumPivotY: number
  centerPivot: [number, number]
}

export const MASCOT_SPRITES = rigManifest.dummy.mascot as unknown as Record<MascotState, MascotSprite>

export const PENDULUM_SWAY_DEG = {
  hit_light: 6,
  hit_heavy: 11,
  block: 4,
} as const

export function mascotSprite(state: MascotState): MascotSprite {
  return MASCOT_SPRITES[state]
}

export function bagBodyHeight(state: MascotState): number {
  const sprite = mascotSprite(state)
  return sprite.anchorBottomCenter[1] * sprite.height
}

export function bagAnchorOffset(state: MascotState): { x: number; y: number } {
  const sprite = mascotSprite(state)
  return {
    x: sprite.anchorBottomCenter[0] * sprite.width,
    y: sprite.anchorBottomCenter[1] * sprite.height,
  }
}

export const LEGACY_DUMMY_HEIGHT = 82
export const P1_STANDING_HEIGHT_UNIT = 168
export const DUMMY_HEIGHT_RATIO = 1

export function mascotPixelScale(stageScale: number): number {
  return (LEGACY_DUMMY_HEIGHT * stageScale) / MASCOT_SPRITES.idle.height
}

export function p1StandingHeight(spriteScale: number): number {
  return P1_STANDING_HEIGHT_UNIT * spriteScale
}

export function dummyRenderedHeight(spriteScale: number, ratio = DUMMY_HEIGHT_RATIO): number {
  return p1StandingHeight(spriteScale) * ratio
}

export function mascotScaleMatchingP1(spriteScale: number, ratio = DUMMY_HEIGHT_RATIO): number {
  return dummyRenderedHeight(spriteScale, ratio) / LEGACY_DUMMY_HEIGHT
}

export type DummyHitzone = 'high' | 'mid' | 'low' | 'throw'

export function dummyHitzoneCenter(zone: DummyHitzone): number {
  if (zone === 'high') return 0.76
  if (zone === 'low') return 0.22
  if (zone === 'throw') return 0.56
  return 0.5
}

export function dummyContactY(
  groundY: number,
  dummyLift: number,
  dummyHeight: number,
  zone: DummyHitzone | null,
): number {
  const frac = zone ? dummyHitzoneCenter(zone) : 0.5
  return groundY - dummyLift - dummyHeight * frac
}

export function mascotHorizontalReach(state: MascotState, dummyHeight: number): number {
  const sprite = mascotSprite(state)
  const scale = dummyHeight / MASCOT_SPRITES.idle.height
  const left = sprite.anchorBottomCenter[0] * sprite.width * scale
  const right = (1 - sprite.anchorBottomCenter[0]) * sprite.width * scale
  const pad = state === 'juggle' ? dummyHeight * 0.12 : dummyHeight * 0.04
  return Math.max(left, right) + pad
}

export function selectMascotState(input: {
  grounded: boolean
  knockdown: boolean
  airborne: boolean
  outcome: 'hit' | 'block' | 'whiff' | null
  weight: 'light' | 'medium' | 'heavy' | 'super'
  perfect: boolean
  recoveryRemaining: number
}): MascotState {
  if (input.knockdown || (input.recoveryRemaining > 0 && input.knockdown)) return 'knockdown'
  if (input.airborne || !input.grounded) return 'juggle'
  if (input.outcome === 'whiff') return 'whiff'
  if (input.outcome === 'block') return 'block'
  if (input.perfect && input.outcome === 'hit') return 'perfect'
  if (input.outcome === 'hit' && (input.weight === 'heavy' || input.weight === 'super')) return 'hit_heavy'
  if (input.outcome === 'hit') return 'hit_light'
  if (input.recoveryRemaining > 0) return 'hit_light'
  return 'idle'
}

export function pendulumAmplitude(state: MascotState): number {
  if (state === 'hit_light' || state === 'perfect') return PENDULUM_SWAY_DEG.hit_light
  if (state === 'hit_heavy') return PENDULUM_SWAY_DEG.hit_heavy
  if (state === 'block') return PENDULUM_SWAY_DEG.block
  return 0
}

export function mascotPivot(state: MascotState, grounded: boolean): { x: number; y: number; mode: 'pendulum' | 'center' | 'floor' } {
  const sprite = mascotSprite(state)
  if (state === 'knockdown') return { x: 0.5, y: sprite.anchorBottomCenter[1], mode: 'floor' }
  if (!grounded || state === 'juggle') return { x: sprite.centerPivot[0], y: sprite.centerPivot[1], mode: 'center' }
  return { x: sprite.anchorBottomCenter[0], y: sprite.pendulumPivotY, mode: 'pendulum' }
}

export function juggleRotationDeg(vy: number): number {
  return Math.max(-28, Math.min(28, vy * 2.4))
}
