import type { MartialArchetypeId, MoveVisualSpec } from './moveVisualMapper'
import { presentationVfx, type VfxStyle } from './stageVfx'
import {
  juggleRotationDeg,
  pendulumAmplitude,
  selectMascotState,
  type MascotState,
} from './dummyMascot'

export const STAGE_GRAVITY = 0.55
export const STAGE_FRICTION = 0.84
export const STAGE_METER_PX = 78
export const RECOVERY_FRAMES = 14

export const HITSTOP_BANDS = {
  light: { min: 6, max: 8, base: 7 },
  medium: { min: 9, max: 10, base: 9 },
  heavy: { min: 12, max: 14, base: 13 },
  super: { min: 14, max: 16, base: 15 },
} as const

export type HitWeight = keyof typeof HITSTOP_BANDS

export interface DummyPhysics {
  x: number
  y: number
  vx: number
  vy: number
  grounded: boolean
  recoveryRemaining: number
  knockdown: boolean
  wallBounce: boolean
}

export interface SparkState {
  style: VfxStyle
  remaining: number
}

export interface StagePhysicsState {
  tick: number
  hitstopRemaining: number
  poseFrozen: boolean
  posePlayhead: number | null
  p2ShakeX: number
  stagePunchX: number
  dummy: DummyPhysics
  hitzone: MoveVisualSpec['hitzone'] | null
  hitzoneVisible: boolean
  spark: SparkState | null
  petalCount: number
  flashesEnabled: boolean
  mascotState: MascotState
  mascotSwayDeg: number
  mascotRotDeg: number
  lastOutcome: 'hit' | 'block' | 'whiff' | null
  lastWeight: 'light' | 'medium' | 'heavy' | 'super'
  lastPerfect: boolean
  outcomeHold: number
}

export interface ImpactInput {
  spec: MoveVisualSpec
  outcome: 'hit' | 'block' | 'whiff'
  facing: 1 | -1
  frameClean?: boolean
  counter?: boolean
  wallBounce?: boolean
}

export interface StagePhysics {
  state: StagePhysicsState
  setPresentationFlags: (flags: { stealth: boolean; reducedMotion: boolean }) => void
  catchUpTo: (engineFrame: number) => void
  notePosePlayhead: (playhead: number | null) => void
  onImpact: (input: ImpactInput) => void
  reset: () => void
}

const LIGHT_ARCHETYPES: ReadonlySet<MartialArchetypeId> = new Set([
  'stand_light',
  'crouch_light',
  'jump_light',
  'low_poke',
])

const HEAVY_ARCHETYPES: ReadonlySet<MartialArchetypeId> = new Set([
  'stand_heavy',
  'crouch_heavy',
  'jump_heavy',
  'crouch_sweep',
  'launcher',
  'rising_dp',
  'anti_air_uppercut',
  'counter_reversal',
  'ground_slam',
  'heat_drive_burst',
])

const LAUNCH_ARCHETYPES: ReadonlySet<MartialArchetypeId> = new Set([
  'launcher',
  'rising_dp',
  'anti_air_uppercut',
  'jump_light',
  'jump_medium',
  'jump_heavy',
  'air_special',
  'dive_kick',
])

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function restDummy(): DummyPhysics {
  return {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    grounded: true,
    recoveryRemaining: 0,
    knockdown: false,
    wallBounce: false,
  }
}

export function hitWeightFromSpec(spec: MoveVisualSpec, counter = false): HitWeight {
  if (spec.superFinisherArchetype) return 'super'
  if (counter || HEAVY_ARCHETYPES.has(spec.archetypeId)) return 'heavy'
  if (LIGHT_ARCHETYPES.has(spec.archetypeId)) return 'light'
  return 'medium'
}

export function authenticHitstopFrames(spec: MoveVisualSpec, opts: { counter?: boolean } = {}): number {
  const weight = hitWeightFromSpec(spec, Boolean(opts.counter))
  const band = HITSTOP_BANDS[weight]
  const scaled = Math.round(band.base * spec.visualProfile.hitstopMultiplier)
  return clamp(scaled, band.min, band.max)
}

export function dropShadowMetrics(height: number): { rx: number; ry: number; alpha: number } {
  const lift = Math.max(0, height)
  const scale = 1 / (1 + lift / 70)
  return {
    rx: 36 * scale,
    ry: 8 * scale,
    alpha: Math.max(0.14, 0.48 * scale),
  }
}

function launchSpeed(spec: MoveVisualSpec): number {
  if (spec.superFinisherArchetype === 'super_rising_launcher') return 13.4
  if (LAUNCH_ARCHETYPES.has(spec.archetypeId) || spec.jugglePopHeight >= 0.75) {
    return 8.6 + spec.jugglePopHeight * 3.1
  }
  if (spec.archetypeId === 'crouch_sweep' || spec.archetypeId === 'ground_slam') return 3.4
  return 0
}

function pushbackSpeed(spec: MoveVisualSpec, wallBounce: boolean): number {
  if (wallBounce || spec.archetypeId === 'lunging_rush' || spec.archetypeId === 'heat_drive_burst') return 5.4
  const weight = hitWeightFromSpec(spec)
  if (weight === 'super') return 4.6
  if (weight === 'heavy') return 3.8
  if (weight === 'medium') return 2.6
  return 1.7
}

export function createStagePhysics(): StagePhysics {
  let stealth = false
  let reducedMotion = false
  let facing: 1 | -1 = 1
  let pendingLaunch = 0
  let pendingPush = 0
  let pendingKnockdown = false
  let pendingWall = false
  let sparkLife = 0
  let hitzoneLife = 0

  const state: StagePhysicsState = {
    tick: 0,
    hitstopRemaining: 0,
    poseFrozen: false,
    posePlayhead: null,
    p2ShakeX: 0,
    stagePunchX: 0,
    dummy: restDummy(),
    hitzone: null,
    hitzoneVisible: false,
    spark: null,
    petalCount: 0,
    flashesEnabled: true,
    mascotState: 'idle',
    mascotSwayDeg: 0,
    mascotRotDeg: 0,
    lastOutcome: null,
    lastWeight: 'medium',
    lastPerfect: false,
    outcomeHold: 0,
  }

  let swayVel = 0

  const quiet = () => stealth || reducedMotion

  const applyShake = () => {
    if (state.hitstopRemaining <= 0) {
      state.p2ShakeX = 0
      state.stagePunchX = 0
      return
    }
    const sign = state.tick % 2 === 0 ? 1 : -1
    const amp = state.hitstopRemaining >= 12 ? 4 : 3
    state.p2ShakeX = sign * amp
    state.stagePunchX = sign * 1
  }

  const applyLaunch = () => {
    if (pendingLaunch > 0) {
      state.dummy.grounded = false
      state.dummy.vy = -pendingLaunch
      state.dummy.vy += STAGE_GRAVITY
      state.dummy.y = Math.max(0.5, -state.dummy.vy)
    }
    state.dummy.vx = facing * pendingPush
    state.dummy.knockdown = pendingKnockdown
    state.dummy.wallBounce = pendingWall
    pendingLaunch = 0
    pendingPush = 0
  }

  const integrateDummy = () => {
    if (state.dummy.recoveryRemaining > 0) {
      state.dummy.recoveryRemaining -= 1
      state.dummy.vx *= STAGE_FRICTION
      state.dummy.x += state.dummy.vx
      if (state.dummy.recoveryRemaining === 0) state.dummy.knockdown = false
      return
    }
    if (state.dummy.grounded) {
      state.dummy.vx *= STAGE_FRICTION
      state.dummy.x += state.dummy.vx
      if (Math.abs(state.dummy.vx) < 0.04) state.dummy.vx = 0
      return
    }
    state.dummy.vy += STAGE_GRAVITY
    state.dummy.y -= state.dummy.vy
    state.dummy.vx *= STAGE_FRICTION
    state.dummy.x += state.dummy.vx
    if (state.dummy.wallBounce && Math.abs(state.dummy.x) > 86) {
      state.dummy.x = Math.sign(state.dummy.x) * 86
      state.dummy.vx *= -0.62
      state.dummy.wallBounce = false
    }
    if (state.dummy.y <= 0 && state.dummy.vy > 0) {
      state.dummy.y = 0
      state.dummy.vy = 0
      state.dummy.grounded = true
      state.dummy.recoveryRemaining = RECOVERY_FRAMES
    }
  }

  const step = () => {
    state.tick += 1
    if (state.hitstopRemaining > 0) {
      state.hitstopRemaining -= 1
      state.poseFrozen = state.hitstopRemaining > 0
      applyShake()
      if (state.hitstopRemaining === 0) {
        state.poseFrozen = false
        applyLaunch()
      }
    } else {
      state.poseFrozen = false
      applyShake()
      integrateDummy()
    }

    if (sparkLife > 0) {
      sparkLife -= 1
      if (state.spark) state.spark.remaining = sparkLife
      if (sparkLife <= 0) state.spark = null
    }
    if (state.petalCount > 0 && !state.poseFrozen) {
      state.petalCount = Math.max(0, state.petalCount - 1)
    }
    if (hitzoneLife > 0) {
      hitzoneLife -= 1
      state.hitzoneVisible = hitzoneLife > 0
      if (!state.hitzoneVisible) state.hitzone = null
    }

    if (state.outcomeHold > 0) state.outcomeHold -= 1
    else if (state.lastOutcome && state.dummy.grounded && state.dummy.recoveryRemaining === 0) {
      state.lastOutcome = null
      state.lastPerfect = false
    }
    state.mascotState = selectMascotState({
      grounded: state.dummy.grounded,
      knockdown: state.dummy.knockdown,
      airborne: !state.dummy.grounded,
      outcome: state.lastOutcome,
      weight: state.lastWeight,
      perfect: state.lastPerfect,
      recoveryRemaining: state.dummy.recoveryRemaining,
    })
    if (state.dummy.grounded && state.mascotState !== 'knockdown') {
      const amp = pendulumAmplitude(state.mascotState)
      swayVel += (-state.mascotSwayDeg * 0.22) + (amp === 0 ? 0 : 0)
      swayVel *= 0.82
      state.mascotSwayDeg += swayVel
      if (Math.abs(state.mascotSwayDeg) < 0.05 && Math.abs(swayVel) < 0.05) {
        state.mascotSwayDeg = 0
        swayVel = 0
      }
      state.mascotRotDeg = state.mascotSwayDeg
    } else if (!state.dummy.grounded) {
      state.mascotRotDeg = juggleRotationDeg(state.dummy.vy)
      state.mascotSwayDeg = 0
      swayVel = 0
    } else {
      state.mascotRotDeg = 0
      state.mascotSwayDeg = 0
      swayVel = 0
    }
  }

  const physics: StagePhysics = {
    state,
    setPresentationFlags(flags) {
      stealth = flags.stealth
      reducedMotion = flags.reducedMotion
      state.flashesEnabled = !quiet()
      if (quiet()) {
        state.spark = null
        state.petalCount = 0
        sparkLife = 0
      }
    },
    catchUpTo(engineFrame) {
      if (!Number.isFinite(engineFrame)) return
      const target = Math.max(0, Math.floor(engineFrame))
      if (target < state.tick) {
        physics.reset()
      }
      while (state.tick < target) step()
    },
    notePosePlayhead(playhead) {
      if (state.poseFrozen) return
      state.posePlayhead = playhead
    },
    onImpact(input) {
      facing = input.facing
      const vfx = presentationVfx(input.spec, {
        stealth,
        reducedMotion,
        frameClean: input.frameClean,
      })
      state.hitzone = input.spec.hitzone
      state.hitzoneVisible = true
      hitzoneLife = 18
      state.flashesEnabled = vfx.flashesEnabled

      state.lastOutcome = input.outcome
      state.lastWeight = hitWeightFromSpec(input.spec, Boolean(input.counter))
      state.lastPerfect = Boolean(input.frameClean)
      state.outcomeHold = 18
      if (input.outcome === 'whiff') {
        state.hitstopRemaining = 0
        state.poseFrozen = false
        applyShake()
        return
      }

      const amp = pendulumAmplitude(
        input.outcome === 'block' ? 'block' : state.lastWeight === 'heavy' || state.lastWeight === 'super' ? 'hit_heavy' : 'hit_light',
      )
      swayVel = (input.facing === 1 ? 1 : -1) * amp * 0.55
      state.mascotSwayDeg = (input.facing === 1 ? -1 : 1) * amp

      state.hitstopRemaining = authenticHitstopFrames(input.spec, { counter: input.counter })
      state.poseFrozen = true
      applyShake()

      pendingLaunch = input.outcome === 'hit' ? launchSpeed(input.spec) : 0
      pendingPush = pushbackSpeed(input.spec, Boolean(input.wallBounce))
      pendingKnockdown =
        input.outcome === 'hit' &&
        (input.spec.archetypeId === 'crouch_sweep' || input.spec.archetypeId === 'ground_slam')
      pendingWall = Boolean(input.wallBounce) || input.spec.archetypeId === 'lunging_rush'

      if (vfx.flashesEnabled) {
        sparkLife = input.outcome === 'block' ? 8 : 12
        state.spark = { style: vfx.style, remaining: sparkLife }
        state.petalCount = vfx.petalsEnabled ? 24 : 0
      } else {
        sparkLife = 0
        state.spark = null
        state.petalCount = 0
      }
    },
    reset() {
      state.tick = 0
      state.hitstopRemaining = 0
      state.poseFrozen = false
      state.posePlayhead = null
      state.p2ShakeX = 0
      state.stagePunchX = 0
      state.dummy = restDummy()
      state.hitzone = null
      state.hitzoneVisible = false
      state.spark = null
      state.petalCount = 0
      state.flashesEnabled = !quiet()
      state.mascotState = 'idle'
      state.mascotSwayDeg = 0
      state.mascotRotDeg = 0
      state.lastOutcome = null
      state.lastWeight = 'medium'
      state.lastPerfect = false
      state.outcomeHold = 0
      swayVel = 0
      pendingLaunch = 0
      pendingPush = 0
      pendingKnockdown = false
      pendingWall = false
      sparkLife = 0
      hitzoneLife = 0
    },
  }

  return physics
}
