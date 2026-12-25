import { describe, expect, it } from 'vitest'
import { createStageClock } from './stageClock'
import { createStageRafLoop } from './stageRaf'

describe('dual-clock hit-stop', () => {
  it('freezes only the stage pose clock and truncates immediately when step k+1 lands', () => {
    const clock = createStageClock()
    clock.syncEngine({ frame: 10, stepIndex: 1, lastSuccessFrame: 10, status: 'running' })
    clock.onContact({ strength: 'medium', outcome: 'hit' })
    expect(clock.hitStopRemaining).toBeGreaterThanOrEqual(3)
    expect(clock.hitStopRemaining).toBeLessThanOrEqual(5)
    expect(clock.visualFrozen).toBe(true)

    const playheadBefore = clock.meterPlayhead
    clock.tickEngine({ frame: 11, stepIndex: 1, lastSuccessFrame: 10, status: 'running' })
    expect(clock.meterPlayhead).toBe((playheadBefore ?? 0) + 1)
    expect(clock.engineFrame).toBe(11)
    expect(clock.visualFrozen).toBe(true)

    clock.tickEngine({ frame: 12, stepIndex: 2, lastSuccessFrame: 12, status: 'running' })
    expect(clock.hitStopRemaining).toBe(0)
    expect(clock.visualFrozen).toBe(false)
    expect(clock.meterPlayhead).toBe(0)
    expect(clock.engineFrame).toBe(12)
  })

  it('never delays engine ticks or the Frame Meter playhead during visual hit-stop', () => {
    const clock = createStageClock()
    clock.syncEngine({ frame: 20, stepIndex: 1, lastSuccessFrame: 20, status: 'running' })
    clock.onContact({ strength: 'heavy', outcome: 'hit' })
    const frames: number[] = []
    const heads: Array<number | null> = []
    for (let i = 1; i <= 4; i += 1) {
      clock.tickEngine({ frame: 20 + i, stepIndex: 1, lastSuccessFrame: 20, status: 'running' })
      frames.push(clock.engineFrame)
      heads.push(clock.meterPlayhead)
    }
    expect(frames).toEqual([21, 22, 23, 24])
    expect(heads).toEqual([1, 2, 3, 4])
  })
})

describe('stealth RAF cancellation', () => {
  it('cancels the canvas RAF immediately when Stealth Mode hides the stage', () => {
    const scheduled: number[] = []
    let nextId = 1
    const cancelled: number[] = []
    const loop = createStageRafLoop({
      requestFrame: (cb) => {
        const id = nextId
        nextId += 1
        scheduled.push(id)
        queueMicrotask(() => cb(16))
        return id
      },
      cancelFrame: (id) => {
        cancelled.push(id)
      },
      draw: () => undefined,
      isIdle: () => false,
    })
    loop.start()
    expect(loop.isRunning()).toBe(true)
    loop.setHidden(true)
    expect(loop.isRunning()).toBe(false)
    expect(cancelled.length).toBeGreaterThan(0)
    loop.setHidden(false)
    expect(loop.isRunning()).toBe(true)
    loop.stop()
  })

  it('skips redundant idle draws while the display loop keeps ticking', async () => {
    let draws = 0
    let idle = false
    const pending: Array<(now: number) => void> = []
    const loop = createStageRafLoop({
      requestFrame: (cb) => {
        pending.push(cb)
        return pending.length
      },
      cancelFrame: () => undefined,
      draw: () => {
        draws += 1
      },
      isIdle: () => idle,
    })
    loop.start()
    pending.shift()?.(16)
    expect(draws).toBe(1)
    idle = true
    pending.shift()?.(32)
    pending.shift()?.(48)
    expect(draws).toBe(1)
    loop.stop()
  })
})
