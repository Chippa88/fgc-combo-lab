import { CHARGE_BUFFER_DEFAULT } from './leniency'
import { isBack, isDown } from './socd'
import type { ChargeDir, ChargeState, Dir } from './types'

export function emptyCharge(): ChargeState {
  return {
    backFrames: 0,
    downFrames: 0,
    backStored: 0,
    downStored: 0,
    backBuffer: 0,
    downBuffer: 0,
  }
}

export function tickCharge(
  prev: ChargeState,
  dir: Dir,
  bufferFrames = CHARGE_BUFFER_DEFAULT,
): ChargeState {
  const next = { ...prev }

  if (isBack(dir)) {
    next.backFrames += 1
    next.backStored = next.backFrames
    next.backBuffer = bufferFrames
  } else {
    if (next.backFrames > 0) {
      next.backStored = next.backFrames
      next.backBuffer = bufferFrames
    } else if (next.backBuffer > 0) {
      next.backBuffer -= 1
      if (next.backBuffer === 0) next.backStored = 0
    }
    next.backFrames = 0
  }

  if (isDown(dir)) {
    next.downFrames += 1
    next.downStored = next.downFrames
    next.downBuffer = bufferFrames
  } else {
    if (next.downFrames > 0) {
      next.downStored = next.downFrames
      next.downBuffer = bufferFrames
    } else if (next.downBuffer > 0) {
      next.downBuffer -= 1
      if (next.downBuffer === 0) next.downStored = 0
    }
    next.downFrames = 0
  }

  return next
}

export function chargeAvailable(charge: ChargeState, which: ChargeDir): number {
  if (which === 'back') {
    if (charge.backFrames > 0) return charge.backFrames
    if (charge.backBuffer > 0) return charge.backStored
    return 0
  }
  if (charge.downFrames > 0) return charge.downFrames
  if (charge.downBuffer > 0) return charge.downStored
  return 0
}

export function liveChargeFrames(charge: ChargeState, which: ChargeDir): number {
  return which === 'back' ? charge.backFrames : charge.downFrames
}
