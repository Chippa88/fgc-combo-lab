import { describe, expect, it } from 'vitest'
import { emptyGradeTelemetry, gradeExecution } from './grading'
import {
  canAwardJustFrame,
  canSubmitBossRush,
  practiceSpeedBadge,
  scaleChargeFrames,
  scaleWindow,
} from './practiceSpeed'

describe('slow-motion practice speed guards', () => {
  it('widens cancel, link, and charge windows at 50% and 75%', () => {
    expect(scaleWindow(14, 100)).toBe(14)
    expect(scaleWindow(14, 75)).toBe(19)
    expect(scaleWindow(14, 50)).toBe(28)
    expect(scaleChargeFrames(50, 50)).toBe(100)
    expect(scaleChargeFrames(50, 75)).toBe(67)
  })

  it('never awards JUST FRAME on a non-100% run even with perfect telemetry', () => {
    const perfect = gradeExecution(true, emptyGradeTelemetry())
    expect(perfect?.grade).toBe('perfect')
    expect(canAwardJustFrame(100)).toBe(true)
    expect(canAwardJustFrame(75)).toBe(false)
    expect(canAwardJustFrame(50)).toBe(false)
  })

  it('blocks Boss Rush leaderboard submits unless speed is 100%', () => {
    expect(canSubmitBossRush(100)).toBe(true)
    expect(canSubmitBossRush(75)).toBe(false)
    expect(canSubmitBossRush(50)).toBe(false)
  })

  it('badges non-100% runs as Practice Speed', () => {
    expect(practiceSpeedBadge(100)).toBeNull()
    expect(practiceSpeedBadge(75)).toBe('Practice Speed (75%)')
    expect(practiceSpeedBadge(50)).toBe('Practice Speed (50%)')
  })
})
