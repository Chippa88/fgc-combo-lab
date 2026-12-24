export type HitConfirmFlash = 'hit' | 'block'

export interface HitConfirmEval {
  flash: HitConfirmFlash
  starterDone: boolean
  followUpAttempted: boolean
  comboComplete: boolean
  blockWindowExpired: boolean
}

export interface HitConfirmResult {
  status: 'pending' | 'success' | 'fail'
  message?: string
}

export interface HitConfirmStats {
  attempts: number
  successes: number
}

export function rollHitConfirm(rng: () => number = Math.random): HitConfirmFlash {
  return rng() < 0.5 ? 'hit' : 'block'
}

export function evaluateHitConfirm(input: HitConfirmEval): HitConfirmResult {
  if (!input.starterDone) return { status: 'pending' }
  if (input.flash === 'block') {
    if (input.followUpAttempted) {
      return { status: 'fail', message: 'Punished on Block!' }
    }
    if (input.blockWindowExpired) return { status: 'success' }
    return { status: 'pending' }
  }
  if (input.comboComplete) return { status: 'success' }
  if (input.blockWindowExpired && !input.followUpAttempted) {
    return { status: 'fail', message: 'Dropped the hit confirm — finish the combo on HIT' }
  }
  return { status: 'pending' }
}

export function emptyHitConfirmStats(): HitConfirmStats {
  return { attempts: 0, successes: 0 }
}

export function recordHitConfirm(stats: HitConfirmStats, ok: boolean): HitConfirmStats {
  return {
    attempts: stats.attempts + 1,
    successes: stats.successes + (ok ? 1 : 0),
  }
}

export function hitConfirmAccuracy(stats: HitConfirmStats): number {
  if (stats.attempts <= 0) return 0
  return Math.round((stats.successes / stats.attempts) * 100)
}
