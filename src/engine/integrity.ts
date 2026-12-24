import type { FrameSnap, SocdMode } from './types'

const FRAME_MS = 1000 / 60

export interface IntegrityTelemetry {
  socdMode: SocdMode
  minHoldFrames: number
  impossibleSimultaneousOpposites: number
  humanTimingVarianceMs: number
  integrityVerified: boolean
  integritySummary: string
}

export function emptyIntegrity(socdMode: SocdMode): IntegrityTelemetry {
  return {
    socdMode,
    minHoldFrames: 0,
    impossibleSimultaneousOpposites: 0,
    humanTimingVarianceMs: 0,
    integrityVerified: true,
    integritySummary: 'SOCD Verified',
  }
}

export function measureIntegrity(
  snaps: FrameSnap[],
  socdMode: SocdMode,
): IntegrityTelemetry {
  let minHold = Number.POSITIVE_INFINITY
  let hold = 0
  let prevKey = ''
  let impossible = 0
  const pressGaps: number[] = []
  let lastPressFrame: number | null = null

  for (const snap of snaps) {
    if ((snap.left && snap.right) || (snap.up && snap.down)) impossible += 1
    const key = `${snap.dir}:${snap.held.join('+')}`
    if (key === prevKey) {
      hold += 1
    } else {
      if (prevKey) minHold = Math.min(minHold, hold)
      prevKey = key
      hold = 1
    }
    if (snap.pressed.length > 0) {
      if (lastPressFrame !== null) pressGaps.push(snap.frame - lastPressFrame)
      lastPressFrame = snap.frame
    }
  }
  if (prevKey) minHold = Math.min(minHold, hold)
  if (!Number.isFinite(minHold)) minHold = 0

  const variance = timingVarianceMs(pressGaps)
  const verified = impossible === 0
  return {
    socdMode,
    minHoldFrames: minHold,
    impossibleSimultaneousOpposites: impossible,
    humanTimingVarianceMs: variance,
    integrityVerified: verified,
    integritySummary: verified ? 'SOCD Verified' : 'SOCD leak detected',
  }
}

function timingVarianceMs(gaps: number[]): number {
  if (gaps.length === 0) return 0
  const mean = gaps.reduce((sum, n) => sum + n, 0) / gaps.length
  const variance = gaps.reduce((sum, n) => sum + (n - mean) ** 2, 0) / gaps.length
  return Math.round(Math.sqrt(variance) * FRAME_MS)
}
