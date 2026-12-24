import { LENIENCY } from './leniency'
import type { TrialStep } from './types'

export type ExecutionGrade = 'clear' | 'perfect'

export interface GradeTelemetry {
  extraInputs: number
  looseSteps: number
  dirtyCharge: number
  dirtySocd: number
  tightCancels: number
  timedSteps: number
}

export interface GradeResult {
  grade: ExecutionGrade
  stars: 1 | 2
  label: string
  diagnostic: string
  extraInputs: number
  looseSteps: number
  dirtyCharge: number
  dirtySocd: number
}

export function emptyGradeTelemetry(): GradeTelemetry {
  return {
    extraInputs: 0,
    looseSteps: 0,
    dirtyCharge: 0,
    dirtySocd: 0,
    tightCancels: 0,
    timedSteps: 0,
  }
}

export function tightWindowMax(step: TrialStep, prev: TrialStep | undefined): number {
  const strict = LENIENCY.strict
  const isCancel = Boolean(prev && (step.motion !== 'none' || prev.motion === 'none'))
  return step.windowMax ?? (isCancel ? strict.cancelMax : strict.linkMax)
}

export function isLooseTiming(
  elapsed: number,
  step: TrialStep,
  prev: TrialStep | undefined,
  timed: boolean,
): boolean {
  if (!timed) return false
  return elapsed > tightWindowMax(step, prev)
}

export function gradeExecution(ok: boolean, telemetry: GradeTelemetry): GradeResult | null {
  if (!ok) return null
  const perfect =
    telemetry.extraInputs === 0 &&
    telemetry.looseSteps === 0 &&
    telemetry.dirtyCharge === 0 &&
    telemetry.dirtySocd === 0
  if (perfect) {
    const tight =
      telemetry.timedSteps === 0
        ? '0 extra inputs, tight cancel'
        : `0 extra inputs, tight cancel`
    return {
      grade: 'perfect',
      stars: 2,
      label: '★★ JUST FRAME',
      diagnostic: `★★ JUST FRAME · ${tight}`,
      extraInputs: 0,
      looseSteps: 0,
      dirtyCharge: 0,
      dirtySocd: 0,
    }
  }

  const reasons: string[] = []
  if (telemetry.extraInputs > 0) {
    reasons.push(
      `${telemetry.extraInputs} extra input${telemetry.extraInputs === 1 ? '' : 's'}`,
    )
  }
  if (telemetry.looseSteps > 0) {
    reasons.push(
      telemetry.looseSteps === 1 ? 'loose cancel timing' : `${telemetry.looseSteps} loose cancels`,
    )
  }
  if (telemetry.dirtyCharge > 0) reasons.push('charge hold used buffer')
  if (telemetry.dirtySocd > 0) reasons.push('SOCD leak after cleaning')
  return {
    grade: 'clear',
    stars: 1,
    label: '★ CONNECTED',
    diagnostic: `★ CONNECTED · ${reasons.join(', ') || 'passed the clear window'}`,
    extraInputs: telemetry.extraInputs,
    looseSteps: telemetry.looseSteps,
    dirtyCharge: telemetry.dirtyCharge,
    dirtySocd: telemetry.dirtySocd,
  }
}

export function consistencyPct(clears: number, attempts: number): number {
  if (attempts <= 0) return 0
  return Math.round((clears / attempts) * 100)
}

export function perfectRatePct(perfectClears: number, clears: number): number {
  if (clears <= 0) return 0
  return Math.round((perfectClears / clears) * 100)
}

export function formatMasteryRates(clears: number, attempts: number, perfectClears: number): string {
  return `${consistencyPct(clears, attempts)}% Consistent · ${perfectRatePct(perfectClears, clears)}% Perfect`
}
