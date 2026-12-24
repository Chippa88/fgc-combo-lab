import {
  isBack,
  isCrouch,
  isDown,
  isForward,
  isStand,
  isUp,
} from './socd'
import type {
  Dir,
  DirNeed,
  FrameSnap,
  Leniency,
  MotionId,
  Stance,
} from './types'
import { LENIENCY } from './leniency'

export interface MotionMatch {
  ok: boolean
  reason?: string
  justFrame?: boolean
  framesLate?: number
}

function recent(snaps: FrameSnap[], window: number): FrameSnap[] {
  if (snaps.length === 0) return []
  const now = snaps[snaps.length - 1].frame
  return snaps.filter((s) => now - s.frame <= window)
}

function sawDir(
  snaps: FrameSnap[],
  pred: (d: Dir) => boolean,
  beforeFrame?: number,
): FrameSnap | undefined {
  for (let i = snaps.length - 1; i >= 0; i -= 1) {
    const s = snaps[i]
    if (beforeFrame !== undefined && s.frame >= beforeFrame) continue
    if (pred(s.dir)) return s
  }
  return undefined
}

function firstAfter(
  snaps: FrameSnap[],
  pred: (d: Dir) => boolean,
  afterFrame: number,
): FrameSnap | undefined {
  return snaps.find((s) => s.frame > afterFrame && pred(s.dir))
}

function heldForwardNear(snaps: FrameSnap[], grace: number): boolean {
  const tail = snaps.slice(-1 - grace)
  return tail.some((s) => isForward(s.dir) || s.dir === 3 || s.dir === 6)
}

function heldBackNear(snaps: FrameSnap[], grace: number): boolean {
  const tail = snaps.slice(-1 - grace)
  return tail.some((s) => isBack(s.dir))
}

function heldUpNear(snaps: FrameSnap[], grace: number): boolean {
  const tail = snaps.slice(-1 - grace)
  return tail.some((s) => isUp(s.dir))
}

function current(snaps: FrameSnap[]): FrameSnap | undefined {
  return snaps[snaps.length - 1]
}

export function matchStance(dir: Dir, stance: Stance | undefined): boolean {
  if (!stance || stance === 'any') return true
  if (stance === 'crouch') return isCrouch(dir)
  return isStand(dir) || dir === 5 || isForward(dir) || isBack(dir)
}

export function matchDirNeed(dir: Dir, need: DirNeed | undefined): boolean {
  if (!need || need === 'none' || need === 'any') return true
  if (need === 'back') return isBack(dir)
  if (need === 'forward') return isForward(dir)
  if (need === 'down') return isDown(dir)
  if (need === 'up') return isUp(dir)
  if (need === 'df') return dir === 3
  if (need === 'db') return dir === 1
  if (need === 'neutral') return dir === 5
  return true
}

function matchQcf(snaps: FrameSnap[], leniency: Leniency): MotionMatch {
  const w = LENIENCY[leniency]
  const window = recent(snaps, w.motionWindow)
  const cur = current(window)
  if (!cur) return { ok: false, reason: 'No input yet' }

  if (!heldForwardNear(window, w.buttonDirGrace)) {
    if (cur.dir === 5) {
      return {
        ok: false,
        reason: 'Button landed on Neutral — keep → held when pressing the button',
      }
    }
    return { ok: false, reason: 'Quarter-circle missed → — finish on forward' }
  }

  const down = sawDir(window, isDown)
  if (!down) {
    if (leniency === 'relaxed' && sawDir(window, (d) => d === 3 || d === 6)) {
      return { ok: true }
    }
    return { ok: false, reason: 'Quarter-circle missed ↓ — start from down' }
  }

  if (leniency === 'strict') {
    const df = firstAfter(window, (d) => d === 3, down.frame - 1)
    const fwd = firstAfter(window, (d) => d === 6 || d === 9, down.frame)
    if (!df && !fwd) {
      return { ok: false, reason: 'Strict QCF needs ↓ then ↘ or →' }
    }
  }

  return { ok: true }
}

function matchQcb(snaps: FrameSnap[], leniency: Leniency): MotionMatch {
  const w = LENIENCY[leniency]
  const window = recent(snaps, w.motionWindow)
  const cur = current(window)
  if (!cur) return { ok: false, reason: 'No input yet' }

  if (!heldBackNear(window, w.buttonDirGrace)) {
    if (cur.dir === 5) {
      return {
        ok: false,
        reason: 'Button landed on Neutral — keep ← held when pressing the button',
      }
    }
    return { ok: false, reason: 'Quarter-circle missed ← — finish on back' }
  }

  const down = sawDir(window, isDown)
  if (!down) {
    if (leniency === 'relaxed') return { ok: true }
    return { ok: false, reason: 'Quarter-circle missed ↓ — start from down' }
  }
  return { ok: true }
}

function matchDp(snaps: FrameSnap[], leniency: Leniency): MotionMatch {
  const w = LENIENCY[leniency]
  const window = recent(snaps, w.motionWindow + 4)
  const cur = current(window)
  if (!cur) return { ok: false, reason: 'No input yet' }

  const fwd = sawDir(window, isForward)
  if (!fwd) {
    if (leniency !== 'strict') {
      const down = sawDir(window, isDown)
      const df = current(window)
      if (down && df && (df.dir === 3 || df.dir === 6)) return { ok: true }
    }
    return { ok: false, reason: 'Dragon punch missed → — start with forward' }
  }

  const down = firstAfter(window, isDown, fwd.frame - 1)
  if (!down) {
    return { ok: false, reason: 'Dragon punch missed ↓ after →' }
  }

  const finish = current(window)
  if (!finish) return { ok: false }
  if (!(finish.dir === 3 || finish.dir === 6 || finish.dir === 2 || isForward(finish.dir))) {
    if (leniency === 'strict') {
      return { ok: false, reason: 'Dragon punch should finish on ↘ or →' }
    }
  }
  if (leniency === 'strict' && finish.dir !== 3 && finish.dir !== 6) {
    return { ok: false, reason: 'Strict DP needs → ↓ ↘' }
  }
  return { ok: true }
}

function matchRdp(snaps: FrameSnap[], leniency: Leniency): MotionMatch {
  const w = LENIENCY[leniency]
  const window = recent(snaps, w.motionWindow + 4)
  const back = sawDir(window, isBack)
  if (!back) return { ok: false, reason: 'Reverse DP missed ←' }
  const down = firstAfter(window, isDown, back.frame - 1)
  if (!down) return { ok: false, reason: 'Reverse DP missed ↓ after ←' }
  if (!heldBackNear(window, w.buttonDirGrace) && current(window)?.dir !== 1) {
    return { ok: false, reason: 'Reverse DP should finish on ↙ or ←' }
  }
  return { ok: true }
}

function matchHcf(snaps: FrameSnap[], leniency: Leniency): MotionMatch {
  const w = LENIENCY[leniency]
  const window = recent(snaps, w.motionWindow + 10)
  const back = sawDir(window, isBack)
  if (!back) return { ok: false, reason: 'Half-circle missed ←' }
  const down = firstAfter(window, isDown, back.frame - 1)
  if (!down) return { ok: false, reason: 'Half-circle missed ↓' }
  if (!heldForwardNear(window, w.buttonDirGrace)) {
    return { ok: false, reason: 'Half-circle must finish on →' }
  }
  return { ok: true }
}

function matchHcb(snaps: FrameSnap[], leniency: Leniency): MotionMatch {
  const w = LENIENCY[leniency]
  const window = recent(snaps, w.motionWindow + 10)
  const fwd = sawDir(window, isForward)
  if (!fwd) return { ok: false, reason: 'Half-circle missed →' }
  const down = firstAfter(window, isDown, fwd.frame - 1)
  if (!down) return { ok: false, reason: 'Half-circle missed ↓' }
  if (!heldBackNear(window, w.buttonDirGrace)) {
    return { ok: false, reason: 'Half-circle must finish on ←' }
  }
  return { ok: true }
}

function matchDd(snaps: FrameSnap[], leniency: Leniency): MotionMatch {
  const w = LENIENCY[leniency]
  const window = recent(snaps, w.motionWindow + 6)
  const downs: number[] = []
  let prevDown = false
  for (const s of window) {
    const d = isDown(s.dir)
    if (d && !prevDown) downs.push(s.frame)
    prevDown = d
  }
  if (downs.length < 2) {
    return { ok: false, reason: 'Need two distinct ↓ taps (↓↓)' }
  }
  const cur = current(window)
  if (!cur || !isDown(cur.dir)) {
    return { ok: false, reason: 'Finish ↓↓ on down when pressing the button' }
  }
  return { ok: true }
}

function matchDash(
  snaps: FrameSnap[],
  dir: 'forward' | 'back',
  leniency: Leniency,
): MotionMatch {
  const w = LENIENCY[leniency]
  const window = recent(snaps, w.motionWindow)
  const pred = dir === 'forward' ? isForward : isBack
  const taps: number[] = []
  let prev = false
  for (const s of window) {
    const on = pred(s.dir)
    if (on && !prev) taps.push(s.frame)
    prev = on
  }
  if (taps.length < 2) {
    return {
      ok: false,
      reason: dir === 'forward' ? 'Need a forward dash (→→)' : 'Need a back dash (←←)',
    }
  }
  if (!pred(current(window)?.dir ?? 5)) {
    return { ok: false, reason: 'Hold the dash direction with the button' }
  }
  return { ok: true }
}

function matchQcf2(snaps: FrameSnap[], leniency: Leniency): MotionMatch {
  const w = LENIENCY[leniency]
  const window = recent(snaps, w.motionWindow + 16)
  const downs: number[] = []
  let prevDown = false
  for (const s of window) {
    const d = isDown(s.dir)
    if (d && !prevDown) downs.push(s.frame)
    prevDown = d
  }
  if (downs.length < 2) {
    const first = matchQcf(snaps, leniency)
    if (!first.ok) return first
    return { ok: false, reason: 'Need a second ↓↘→ for the double quarter-circle' }
  }
  if (!heldForwardNear(window, w.buttonDirGrace)) {
    return { ok: false, reason: 'Double QCF must finish on →' }
  }
  return { ok: true }
}

export function matchEwgf(snaps: FrameSnap[], leniency: Leniency): MotionMatch {
  const w = LENIENCY[leniency]
  const window = recent(snaps, w.motionWindow + 8)
  const cur = current(window)
  if (!cur) return { ok: false, reason: 'No input yet' }

  const fwd = sawDir(window, (d) => d === 6 || d === 9)
  if (!fwd) return { ok: false, reason: 'EWGF starts with a → tap' }

  const afterFwd = window.filter((s) => s.frame > fwd.frame)
  const neutral = afterFwd.find((s) => s.dir === 5 || s.dir === 2 || s.dir === 3)
  if (!neutral && leniency === 'strict') {
    return { ok: false, reason: 'EWGF needs a brief neutral (★) after →' }
  }

  const down = afterFwd.find((s) => s.dir === 2 || s.dir === 1 || s.dir === 3)
  if (!down) return { ok: false, reason: 'EWGF missed ↓ after the → tap' }

  if (cur.dir !== 3) {
    return { ok: false, reason: 'EWGF finishes on ↘ — roll from ↓ to ↘' }
  }

  let dfStart = cur.frame
  for (let i = window.length - 1; i >= 0; i -= 1) {
    if (window[i].dir === 3) dfStart = window[i].frame
    else break
  }
  const late = cur.frame - dfStart
  const just = late === 0
  if (!just) {
    return {
      ok: true,
      justFrame: false,
      framesLate: late,
      reason: `Not electric — button came ${late}f after ↘. Press 2 on the same frame as ↘.`,
    }
  }
  return { ok: true, justFrame: true }
}

function matchBackForward(
  snaps: FrameSnap[],
  leniency: Leniency,
  finish: 'forward' | 'back',
): MotionMatch {
  const w = LENIENCY[leniency]
  const window = recent(snaps, w.motionWindow)
  const start = finish === 'forward' ? isBack : isForward
  const end = finish === 'forward' ? isForward : isBack
  const first = sawDir(window, start)
  if (!first) {
    return { ok: false, reason: finish === 'forward' ? 'BF needs Back then Forward' : 'FB needs Forward then Back' }
  }
  const second = firstAfter(window, end, first.frame)
  if (!second) {
    return { ok: false, reason: finish === 'forward' ? 'BF missed Forward' : 'FB missed Back' }
  }
  const cur = current(window)
  if (!cur || !end(cur.dir)) {
    return { ok: false, reason: finish === 'forward' ? 'Keep Forward held for BF' : 'Keep Back held for FB' }
  }
  return { ok: true }
}

export function matchMotion(
  motion: MotionId,
  snaps: FrameSnap[],
  leniency: Leniency,
): MotionMatch {
  switch (motion) {
    case 'none':
      return { ok: true }
    case 'qcf':
      return matchQcf(snaps, leniency)
    case 'qcb':
      return matchQcb(snaps, leniency)
    case 'dp':
      return matchDp(snaps, leniency)
    case 'rdp':
      return matchRdp(snaps, leniency)
    case 'hcf':
    case 'hcfK':
      return matchHcf(snaps, leniency)
    case 'hcb':
      return matchHcb(snaps, leniency)
    case 'dd':
      return matchDd(snaps, leniency)
    case 'ff':
      return matchDash(snaps, 'forward', leniency)
    case 'bb':
      return matchDash(snaps, 'back', leniency)
    case 'bf':
      return matchBackForward(snaps, leniency, 'forward')
    case 'fb':
      return matchBackForward(snaps, leniency, 'back')
    case 'qcf2':
      return matchQcf2(snaps, leniency)
    case 'ewgf':
      return matchEwgf(snaps, leniency)
    case 'chargeBack':
    case 'chargeDown':
      return { ok: true }
    default:
      return { ok: false, reason: 'Unknown motion' }
  }
}

export function chargeFinishOk(
  motion: MotionId,
  snaps: FrameSnap[],
  leniency: Leniency,
): MotionMatch {
  const w = LENIENCY[leniency]
  const window = recent(snaps, w.buttonDirGrace + 2)
  const cur = current(window)
  if (!cur) return { ok: false }
  if (motion === 'chargeBack') {
    if (heldForwardNear(window, w.buttonDirGrace)) return { ok: true }
    if (cur.dir === 5) {
      return {
        ok: false,
        reason: 'Button landed on Neutral — keep → held when pressing the button',
      }
    }
    return { ok: false, reason: 'Charge release needs → with the button' }
  }
  if (motion === 'chargeDown') {
    if (heldUpNear(window, w.buttonDirGrace)) return { ok: true }
    if (cur.dir === 5) {
      return {
        ok: false,
        reason: 'Button landed on Neutral — keep ↑ held when pressing the button',
      }
    }
    return { ok: false, reason: 'Charge release needs ↑ with the button' }
  }
  return { ok: true }
}
