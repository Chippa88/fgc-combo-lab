import { describe, expect, it } from 'vitest'
import {
  consistencyPct,
  emptyGradeTelemetry,
  formatMasteryRates,
  gradeExecution,
  isLooseTiming,
  perfectRatePct,
} from './grading'
import type { TrialStep } from './types'

const linkStep: TrialStep = {
  id: 'a',
  name: 'Stand LP',
  notation: '5LP',
  motion: 'none',
  buttons: ['LP'],
}

const cancelStep: TrialStep = {
  id: 'b',
  name: 'Hadoken',
  notation: '236LP',
  motion: 'qcf',
  buttons: ['LP'],
}

describe('two-star execution grading', () => {
  it('awards Frame-Clean when the clear has zero extra inputs and tight timing', () => {
    const result = gradeExecution(true, emptyGradeTelemetry())
    expect(result?.grade).toBe('perfect')
    expect(result?.stars).toBe(2)
    expect(result?.diagnostic).toBe('★★ JUST FRAME · 0 extra inputs, tight cancel')
  })

  it('awards Clear when extra inputs landed inside the clear window', () => {
    const telemetry = emptyGradeTelemetry()
    telemetry.extraInputs = 2
    const result = gradeExecution(true, telemetry)
    expect(result?.grade).toBe('clear')
    expect(result?.stars).toBe(1)
    expect(result?.diagnostic).toBe('★ CONNECTED · 2 extra inputs')
  })

  it('treats timing past the strict cancel window as a sloppy Clear', () => {
    expect(isLooseTiming(18, cancelStep, linkStep, true)).toBe(true)
    expect(isLooseTiming(8, cancelStep, linkStep, true)).toBe(false)
    const telemetry = emptyGradeTelemetry()
    telemetry.looseSteps = 1
    telemetry.timedSteps = 1
    const result = gradeExecution(true, telemetry)
    expect(result?.diagnostic).toBe('★ CONNECTED · loose cancel timing')
  })

  it('does not grade a failed attempt', () => {
    expect(gradeExecution(false, emptyGradeTelemetry())).toBeNull()
  })

  it('derives Consistency from clears/attempts and Perfect Rate from perfectClears/clears', () => {
    expect(consistencyPct(89, 100)).toBe(89)
    expect(perfectRatePct(53, 100)).toBe(53)
    expect(formatMasteryRates(89, 100, 47)).toBe('89% Consistent · 53% Perfect')
  })
})
