export type HitStrength = 'light' | 'medium' | 'heavy'
export type ContactOutcome = 'hit' | 'block' | 'whiff'

export interface EngineClockSnap {
  frame: number
  stepIndex: number
  lastSuccessFrame: number | null
  status: string
}

export interface StageClock {
  engineFrame: number
  stepIndex: number
  lastSuccessFrame: number | null
  hitStopRemaining: number
  visualFrozen: boolean
  meterPlayhead: number | null
  contactOutcome: ContactOutcome | null
  syncEngine: (snap: EngineClockSnap) => void
  tickEngine: (snap: EngineClockSnap) => void
  onContact: (input: { strength: HitStrength; outcome: ContactOutcome }) => void
}

const HITSTOP: Record<HitStrength, number> = {
  light: 3,
  medium: 4,
  heavy: 5,
}

export function createStageClock(): StageClock {
  const clock: StageClock = {
    engineFrame: 0,
    stepIndex: 0,
    lastSuccessFrame: null,
    hitStopRemaining: 0,
    visualFrozen: false,
    meterPlayhead: null,
    contactOutcome: null,
    syncEngine(snap) {
      applyEngine(clock, snap, false)
    },
    tickEngine(snap) {
      applyEngine(clock, snap, true)
    },
    onContact(input) {
      clock.contactOutcome = input.outcome
      if (input.outcome === 'whiff') {
        clock.hitStopRemaining = 0
        clock.visualFrozen = false
        return
      }
      clock.hitStopRemaining = HITSTOP[input.strength]
      clock.visualFrozen = clock.hitStopRemaining > 0
    },
  }
  return clock
}

function applyEngine(clock: StageClock, snap: EngineClockSnap, tick: boolean) {
  const advancedStep = snap.stepIndex > clock.stepIndex
  clock.engineFrame = snap.frame
  clock.stepIndex = snap.stepIndex
  clock.lastSuccessFrame = snap.lastSuccessFrame
  clock.meterPlayhead =
    snap.lastSuccessFrame !== null ? Math.max(0, snap.frame - snap.lastSuccessFrame) : null
  if (advancedStep) {
    clock.hitStopRemaining = 0
    clock.visualFrozen = false
    return
  }
  if (tick && clock.hitStopRemaining > 0) {
    clock.hitStopRemaining -= 1
    clock.visualFrozen = clock.hitStopRemaining > 0
  }
}

export function copyStageScalars(
  clock: StageClock,
  snap: {
    frame: number
    trial: { stepIndex: number; lastSuccessFrame: number | null; status: string }
    hitFlash: 'hit' | 'block' | null
    side: 'p1' | 'p2'
    airborne: boolean
  },
): void {
  clock.tickEngine({
    frame: snap.frame,
    stepIndex: snap.trial.stepIndex,
    lastSuccessFrame: snap.trial.lastSuccessFrame,
    status: snap.trial.status,
  })
}
