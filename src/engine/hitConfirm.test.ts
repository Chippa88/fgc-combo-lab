import { describe, expect, it } from 'vitest'
import {
  emptyHitConfirmStats,
  evaluateHitConfirm,
  hitConfirmAccuracy,
  recordHitConfirm,
  rollHitConfirm,
} from './hitConfirm'

describe('random hit-confirm drill', () => {
  it('rolls HIT or BLOCK from the supplied rng', () => {
    expect(rollHitConfirm(() => 0.1)).toBe('hit')
    expect(rollHitConfirm(() => 0.9)).toBe('block')
  })

  it('succeeds a HIT only when the full combo completes', () => {
    expect(
      evaluateHitConfirm({
        flash: 'hit',
        starterDone: true,
        followUpAttempted: true,
        comboComplete: true,
        blockWindowExpired: false,
      }),
    ).toEqual({ status: 'success' })
    expect(
      evaluateHitConfirm({
        flash: 'hit',
        starterDone: true,
        followUpAttempted: false,
        comboComplete: false,
        blockWindowExpired: true,
      }).status,
    ).toBe('fail')
  })

  it('succeeds a BLOCK when the player stops after the starter', () => {
    expect(
      evaluateHitConfirm({
        flash: 'block',
        starterDone: true,
        followUpAttempted: false,
        comboComplete: false,
        blockWindowExpired: true,
      }),
    ).toEqual({ status: 'success' })
  })

  it('flags Punished on Block when a follow-up is auto-piloted', () => {
    const result = evaluateHitConfirm({
      flash: 'block',
      starterDone: true,
      followUpAttempted: true,
      comboComplete: false,
      blockWindowExpired: false,
    })
    expect(result.status).toBe('fail')
    expect(result.message).toBe('Punished on Block!')
  })

  it('tracks Hit-Confirm Accuracy %', () => {
    let stats = emptyHitConfirmStats()
    stats = recordHitConfirm(stats, true)
    stats = recordHitConfirm(stats, false)
    stats = recordHitConfirm(stats, true)
    expect(hitConfirmAccuracy(stats)).toBe(67)
  })
})
