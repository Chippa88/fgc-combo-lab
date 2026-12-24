/** Integer 60 Hz simulation step. Display refresh must never change this rate. */
export const SIM_HZ = 60
export const FIXED_DT_MS = 1000 / SIM_HZ
export const MAX_DELTA_MS = 100

const TIME_EPS_MS = 1e-6

export interface FixedTimestepClock {
  frame: number
  elapsedMs: number
  accumulatorMs: number
  advance: (deltaMs: number) => number
  reset: () => void
}

function clampDeltaMs(deltaMs: number): number {
  if (!Number.isFinite(deltaMs) || deltaMs <= 0) return 0
  return Math.min(deltaMs, MAX_DELTA_MS)
}

function framesForElapsed(elapsedMs: number): number {
  return Math.floor(((elapsedMs + TIME_EPS_MS) * SIM_HZ) / 1000)
}

export function createFixedTimestepClock(): FixedTimestepClock {
  const clock: FixedTimestepClock = {
    frame: 0,
    elapsedMs: 0,
    accumulatorMs: 0,
    advance(deltaMs: number) {
      const dt = clampDeltaMs(deltaMs)
      clock.elapsedMs += dt
      const target = framesForElapsed(clock.elapsedMs)
      const steps = Math.max(0, target - clock.frame)
      clock.frame = target
      clock.accumulatorMs = clock.elapsedMs - (clock.frame * 1000) / SIM_HZ
      return steps
    },
    reset() {
      clock.frame = 0
      clock.elapsedMs = 0
      clock.accumulatorMs = 0
    },
  }
  return clock
}

export function framesAfterDeltas(deltas: readonly number[]): number {
  const clock = createFixedTimestepClock()
  for (const delta of deltas) clock.advance(delta)
  return clock.frame
}
