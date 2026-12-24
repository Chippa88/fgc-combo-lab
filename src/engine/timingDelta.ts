export interface TimingDelta {
  frames: number
  kind: 'early' | 'late'
}

export function timingDelta(elapsed: number, min: number, max: number): TimingDelta | null {
  if (elapsed < min) return { frames: elapsed - min, kind: 'early' }
  if (elapsed > max) return { frames: elapsed - max, kind: 'late' }
  return null
}

export function formatTimingDelta(delta: TimingDelta): string {
  if (delta.kind === 'early') return `${delta.frames}f early`
  return `+${delta.frames}f late`
}

export function formatTimingDeltaChip(delta: TimingDelta): string {
  if (delta.kind === 'early') return `EARLY ${delta.frames}f`
  return `LATE +${delta.frames}f`
}

export function windowForTiming(
  windowMin: number | undefined,
  windowMax: number | undefined,
  fallbackMin: number,
  fallbackMax: number,
): { min: number; max: number } {
  return {
    min: windowMin ?? fallbackMin,
    max: windowMax ?? fallbackMax,
  }
}
