import { describe, expect, it } from 'vitest'
import { formatTimingDelta, formatTimingDeltaChip, timingDelta } from './timingDelta'

describe('exact cancel/link timing delta', () => {
  it('reports a negative early miss against the window minimum', () => {
    const delta = timingDelta(0, 2, 14)
    expect(delta).toEqual({ frames: -2, kind: 'early' })
    expect(formatTimingDelta(delta!)).toBe('-2f early')
    expect(formatTimingDeltaChip(delta!)).toBe('EARLY -2f')
  })

  it('reports a positive late miss against the window maximum', () => {
    const delta = timingDelta(17, 0, 14)
    expect(delta).toEqual({ frames: 3, kind: 'late' })
    expect(formatTimingDelta(delta!)).toBe('+3f late')
    expect(formatTimingDeltaChip(delta!)).toBe('LATE +3f')
  })

  it('returns null while the input is inside the window', () => {
    expect(timingDelta(8, 0, 14)).toBeNull()
    expect(timingDelta(0, 0, 14)).toBeNull()
    expect(timingDelta(14, 0, 14)).toBeNull()
  })
})
