import { describe, expect, it } from 'vitest'
import { measureIntegrity } from './integrity'
import type { FrameSnap } from './types'

function snap(partial: Partial<FrameSnap> & Pick<FrameSnap, 'frame'>): FrameSnap {
  return {
    dir: 5,
    left: false,
    right: false,
    up: false,
    down: false,
    rawLeft: false,
    rawRight: false,
    rawUp: false,
    rawDown: false,
    socdX: false,
    socdY: false,
    held: [],
    pressed: [],
    released: [],
    ...partial,
  }
}

describe('raw SOCD integrity', () => {
  it('measures hold timing on raw directions and still verifies cleaned Hitbox SOCD', () => {
    const snaps = [
      snap({ frame: 1, rawLeft: true, rawRight: true, socdX: true, left: false, right: false, dir: 5 }),
      snap({ frame: 2, rawLeft: true, rawRight: true, socdX: true, left: false, right: false, dir: 5 }),
      snap({
        frame: 3,
        rawRight: true,
        right: true,
        dir: 6,
        held: ['LP'],
        pressed: ['LP'],
      }),
    ]
    const result = measureIntegrity(snaps, 'neutral')
    expect(result.rawSimultaneousOpposites).toBe(2)
    expect(result.impossibleSimultaneousOpposites).toBe(0)
    expect(result.minHoldFrames).toBeGreaterThanOrEqual(1)
    expect(result.integrityVerified).toBe(true)
  })

  it('fails verification when cleaned output still has simultaneous opposites', () => {
    const snaps = [
      snap({
        frame: 1,
        rawLeft: true,
        rawRight: true,
        left: true,
        right: true,
        dir: 5,
      }),
    ]
    const result = measureIntegrity(snaps, 'neutral')
    expect(result.impossibleSimultaneousOpposites).toBe(1)
    expect(result.integrityVerified).toBe(false)
  })
})
