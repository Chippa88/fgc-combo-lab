import type { FrameSnap, SocdMode } from './types'

const FRAME_MS = 1000 / 60

export interface IntegrityTelemetry {
  socdMode: SocdMode
  minHoldFrames: number
  impossibleSimultaneousOpposites: number
  rawSimultaneousOpposites: number
  humanTimingVarianceMs: number
  integrityVerified: boolean
  integritySummary: string
}

export function emptyIntegrity(socdMode: SocdMode): IntegrityTelemetry {
  return {
    socdMode,
    minHoldFrames: 0,
    impossibleSimultaneousOpposites: 0,
    rawSimultaneousOpposites: 0,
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
  let cleanedLeak = 0
  let rawSocd = 0
  const pressGaps: number[] = []
  let lastPressFrame: number | null = null

  for (const snap of snaps) {
    if ((snap.rawLeft && snap.rawRight) || (snap.rawUp && snap.rawDown)) rawSocd += 1
    if ((snap.left && snap.right) || (snap.up && snap.down)) cleanedLeak += 1
    const rawDir = rawNumpad(snap)
    const key = `${rawDir}:${snap.held.join('+')}`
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
  const zeroFrame = snaps.length > 2 && minHold < 1
  const macroPerfect = pressGaps.length >= 8 && variance === 0
  const verified = cleanedLeak === 0 && !zeroFrame && !macroPerfect
  let summary = 'SOCD Verified'
  if (cleanedLeak > 0) summary = 'SOCD leak detected'
  else if (zeroFrame) summary = 'Zero-frame hold anomaly'
  else if (macroPerfect) summary = 'Macro-perfect timing'
  return {
    socdMode,
    minHoldFrames: minHold,
    impossibleSimultaneousOpposites: cleanedLeak,
    rawSimultaneousOpposites: rawSocd,
    humanTimingVarianceMs: variance,
    integrityVerified: verified,
    integritySummary: summary,
  }
}

function rawNumpad(snap: FrameSnap): number {
  const x = snap.rawLeft && !snap.rawRight ? -1 : snap.rawRight && !snap.rawLeft ? 1 : 0
  const y = snap.rawDown && !snap.rawUp ? -1 : snap.rawUp && !snap.rawDown ? 1 : 0
  if (x === 0 && y === 0) return 5
  if (x === 0 && y === -1) return 2
  if (x === 0 && y === 1) return 8
  if (x === -1 && y === 0) return 4
  if (x === 1 && y === 0) return 6
  if (x === -1 && y === -1) return 1
  if (x === 1 && y === -1) return 3
  if (x === -1 && y === 1) return 7
  return 9
}

function timingVarianceMs(gaps: number[]): number {
  if (gaps.length === 0) return 0
  const mean = gaps.reduce((sum, n) => sum + n, 0) / gaps.length
  const variance = gaps.reduce((sum, n) => sum + (n - mean) ** 2, 0) / gaps.length
  return Math.round(Math.sqrt(variance) * FRAME_MS)
}
