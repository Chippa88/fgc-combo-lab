import { buttonsMatch } from './buttons'
import { chargeAvailable } from './charge'
import {
  chargeShort,
  cleanCancel,
  cleanLink,
  electric,
  socdOverlap,
  stepOk,
  tooEarly,
  tooLate,
} from './coach'
import { gameTimingWindows } from './gameTiming'
import type { GameId } from './types'
import { chargeFinishOk, matchDirNeed, matchMotion, matchStance } from './motions'
import { scaleChargeFrames, scaleWindow, type PracticeSpeed } from './practiceSpeed'
import { formatTimingDelta, timingDelta } from './timingDelta'
import type {
  ChargeState,
  FrameSnap,
  GameDef,
  Leniency,
  TrialStep,
} from './types'

export type StepResult =
  | { type: 'pending' }
  | { type: 'success'; message: string; justFrame?: boolean; frames: number }
  | { type: 'fail'; message: string }

export function windowFor(
  step: TrialStep,
  prev: TrialStep | undefined,
  leniency: Leniency,
  speed: PracticeSpeed = 100,
  gameId: GameId = 'sf6',
): { min: number; max: number } {
  const w = gameTimingWindows(gameId, leniency)
  const isCancel = Boolean(prev && (step.motion !== 'none' || prev.motion === 'none'))
  const max = scaleWindow(step.windowMax ?? (isCancel ? w.cancelMax : w.linkMax), speed)
  const min = step.windowMin ?? w.earlyMin
  return { min, max }
}

function recentSocd(snaps: FrameSnap[]): boolean {
  return snaps.slice(-8).some((s) => s.socdX || s.socdY)
}

export function evaluateHold(
  step: TrialStep,
  snap: FrameSnap,
  holdCount: number,
): { done: boolean; nextHold: number } {
  if (step.kind !== 'hold') return { done: false, nextHold: 0 }
  const need = step.holdFrames ?? 8
  if (matchDirNeed(snap.dir, step.holdDir ?? 'forward')) {
    const next = holdCount + 1
    return { done: next >= need, nextHold: next }
  }
  return { done: false, nextHold: 0 }
}

export function evaluateStep(args: {
  step: TrialStep
  prev?: TrialStep
  game: GameDef
  snaps: FrameSnap[]
  charge: ChargeState
  lastSuccessFrame: number | null
  leniency: Leniency
  airborne?: boolean
  practiceSpeed?: PracticeSpeed
}): StepResult {
  const { step, prev, game, snaps, charge, lastSuccessFrame, leniency } = args
  const speed = args.practiceSpeed ?? 100
  const snap = snaps[snaps.length - 1]
  if (!snap) return { type: 'pending' }

  if (step.kind === 'hold' || step.kind === 'holdButton') return { type: 'pending' }

  const timed = lastSuccessFrame !== null
  const elapsed = timed ? snap.frame - lastSuccessFrame : 0
  const win = windowFor(step, prev, leniency, speed, game.id)

  if (timed && elapsed > win.max) {
    const delta = timingDelta(elapsed, win.min, win.max)
    return {
      type: 'fail',
      message: `${tooLate(elapsed, prev?.name ?? 'the last move', step.name)}${delta ? ` · ${formatTimingDelta(delta)}` : ''}`,
    }
  }

  if (step.dash) {
    const dashed =
      snap.pressed.includes('DASH') || matchMotion('ff', snaps, leniency).ok
    if (!dashed) return { type: 'pending' }
  }

  const directionalOnly =
    !step.dash &&
    step.buttons.length === 0 &&
    (step.kind === 'jump' || Boolean(step.dirNeed && step.dirNeed !== 'none' && step.dirNeed !== 'any'))

  if (directionalOnly) {
    const wantUp = step.kind === 'jump' || step.dirNeed === 'up'
    const matched = wantUp
      ? snap.dir === 7 || snap.dir === 8 || snap.dir === 9
      : matchDirNeed(snap.dir, step.dirNeed)
    if (!matched) return { type: 'pending' }
  } else if (!step.dash && step.buttons.length === 0 && step.motion !== 'none') {
    const motion = matchMotion(step.motion, snaps, leniency)
    if (!motion.ok) return { type: 'pending' }
  } else if (step.anyButtons?.length) {
    const hit = step.anyButtons.some((id) => snap.pressed.includes(id) || snap.held.includes(id))
    if (!hit) return { type: 'pending' }
  } else {
    const btn = buttonsMatch(game, step.buttons, snap, snaps, leniency)
    if (!btn.ok) {
      if (btn.reason && step.buttons.length > 1 && snap.pressed.length > 0) {
        return { type: 'fail', message: btn.reason }
      }
      return { type: 'pending' }
    }
  }

  if (timed && elapsed < win.min) {
    const delta = timingDelta(elapsed, win.min, win.max)
    return {
      type: 'fail',
      message: `${tooEarly(elapsed, step.name)}${delta ? ` · ${formatTimingDelta(delta)}` : ''}`,
    }
  }

  if (step.air === 'air' && !args.airborne) {
    return {
      type: 'fail',
      message: `${step.name} is an air move — jump or jump-cancel first`,
    }
  }
  if (step.air === 'ground' && args.airborne) {
    return {
      type: 'fail',
      message: `${step.name} is grounded — land before this input`,
    }
  }

  if (!matchStance(snap.dir, step.stance) && step.motion === 'none' && step.air !== 'air') {
    const want = step.stance === 'crouch' ? 'crouch (hold ↓)' : 'stand'
    return { type: 'fail', message: `${step.name} needs ${want}` }
  }

  if (step.dirNeed && step.dirNeed !== 'none' && step.motion === 'none' && !directionalOnly) {
    if (!matchDirNeed(snap.dir, step.dirNeed)) {
      return {
        type: 'fail',
        message: `${step.name} needs ${step.dirNeed} held with the button`,
      }
    }
  }

  if (step.chargeDir && step.chargeFrames) {
    const need = scaleChargeFrames(step.chargeFrames, speed)
    const have = chargeAvailable(charge, step.chargeDir)
    if (have < need) {
      return {
        type: 'fail',
        message: chargeShort(have, need, step.chargeDir),
      }
    }
  }

  if (step.motion === 'chargeBack' || step.motion === 'chargeDown') {
    const fin = chargeFinishOk(step.motion, snaps, leniency)
    if (!fin.ok) {
      const msg = fin.reason ?? 'Charge release direction missed'
      if (recentSocd(snaps) && snap.dir === 5) {
        return { type: 'fail', message: socdOverlap() }
      }
      return { type: 'fail', message: msg }
    }
  } else if (step.motion !== 'none') {
    const motion = matchMotion(step.motion, snaps, leniency)
    if (!motion.ok) {
      if (recentSocd(snaps) && snap.dir === 5) {
        return { type: 'fail', message: socdOverlap() }
      }
      return { type: 'fail', message: motion.reason ?? 'Motion missed' }
    }
    if (step.justFrame) {
      if (!motion.justFrame) {
        return {
          type: 'fail',
          message:
            motion.reason ??
            'Not electric — press 2 on the same frame as ↘',
        }
      }
      return {
        type: 'success',
        message: electric(),
        justFrame: true,
        frames: elapsed,
      }
    }
    if (step.motion === 'ewgf' && motion.justFrame) {
      return {
        type: 'success',
        message: electric(),
        justFrame: true,
        frames: elapsed,
      }
    }
  }

  const frames = elapsed
  let message = stepOk(step.name)
  if (timed) {
    message = step.motion !== 'none' ? cleanCancel(frames) : cleanLink(frames)
  }
  return { type: 'success', message, frames }
}
