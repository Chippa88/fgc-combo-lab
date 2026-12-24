import { describe, expect, it } from 'vitest'
import {
  FIXED_DT_MS,
  MAX_DELTA_MS,
  SIM_HZ,
  createFixedTimestepClock,
  framesAfterDeltas,
} from './fixedTimestep'

function repeat(count: number, deltaMs: number): number[] {
  return Array.from({ length: count }, () => deltaMs)
}

describe('FixedTimestepClock 60 Hz lock', () => {
  it('exports a 1/60s step and a 100ms spiral-of-death clamp', () => {
    expect(SIM_HZ).toBe(60)
    expect(FIXED_DT_MS).toBe(1000 / 60)
    expect(MAX_DELTA_MS).toBe(100)
  })

  it('advances exactly 60 integer frames after 1000ms of 60Hz display deltas', () => {
    expect(framesAfterDeltas(repeat(60, 1000 / 60))).toBe(60)
  })

  it('advances exactly 60 integer frames after 1000ms of 90Hz display deltas', () => {
    expect(framesAfterDeltas(repeat(90, 1000 / 90))).toBe(60)
  })

  it('advances exactly 60 integer frames after 1000ms of 120Hz display deltas', () => {
    expect(framesAfterDeltas(repeat(120, 1000 / 120))).toBe(60)
  })

  it('keeps 60Hz, 90Hz, and 120Hz frame counts identical across a full second', () => {
    const hz60 = framesAfterDeltas(repeat(60, 1000 / 60))
    const hz90 = framesAfterDeltas(repeat(90, 1000 / 90))
    const hz120 = framesAfterDeltas(repeat(120, 1000 / 120))
    expect(hz60).toBe(60)
    expect(hz90).toBe(hz60)
    expect(hz120).toBe(hz60)
  })

  it('stays deterministic under variable jitter whose deltas still sum to 1000ms', () => {
    const jitter = [
      16.2, 17.1, 15.8, 18.4, 14.9, 16.7, 16.6, 16.5, 17.3, 15.5, 16.8, 16.4, 16.9, 16.1, 17.0, 15.8,
      16.6, 16.6, 16.7, 16.5, 18.0, 15.2, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6,
      16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6,
      16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 16.6, 22.2,
    ]
    const total = jitter.reduce((sum, dt) => sum + dt, 0)
    expect(total).toBeGreaterThan(999)
    expect(total).toBeLessThan(1001)
    expect(framesAfterDeltas(jitter)).toBe(60)
  })

  it('clamps a hitch longer than 100ms so the accumulator cannot spiral', () => {
    const clock = createFixedTimestepClock()
    expect(clock.advance(250)).toBe(6)
    expect(clock.frame).toBe(6)
    expect(clock.advance(16.6667)).toBe(1)
    expect(clock.frame).toBe(7)
  })

  it('ignores negative, NaN, and infinite deltas without advancing frames', () => {
    const clock = createFixedTimestepClock()
    expect(clock.advance(-12)).toBe(0)
    expect(clock.advance(Number.NaN)).toBe(0)
    expect(clock.advance(Number.POSITIVE_INFINITY)).toBe(0)
    expect(clock.frame).toBe(0)
  })

  it('never lets presentation time skip or rewind the integer simulation frame', () => {
    const clock = createFixedTimestepClock()
    let last = 0
    for (const dt of repeat(120, 1000 / 120)) {
      const steps = clock.advance(dt)
      expect(clock.frame).toBe(last + steps)
      expect(Number.isInteger(clock.frame)).toBe(true)
      last = clock.frame
    }
    expect(clock.frame).toBe(60)
  })
})
