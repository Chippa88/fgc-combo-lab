import type { TrialDef } from './types'
import { LENIENCY } from './leniency'
import type { Leniency } from './types'
import { scaleWindow, type PracticeSpeed } from './practiceSpeed'

export interface RhythmPlan {
  countInBeats: number
  beatMs: number
  stepOffsetsMs: number[]
}

export function buildRhythmPlan(
  trial: TrialDef,
  leniency: Leniency,
  speed: PracticeSpeed,
): RhythmPlan {
  const beatMs = (1000 / 60) * (100 / speed) * 20
  const offsets: number[] = [0]
  let acc = 0
  for (let i = 1; i < trial.steps.length; i += 1) {
    const step = trial.steps[i]
    const prev = trial.steps[i - 1]
    const isCancel = Boolean(prev && (step.motion !== 'none' || prev.motion === 'none'))
    const max = scaleWindow(step.windowMax ?? (isCancel ? LENIENCY[leniency].cancelMax : LENIENCY[leniency].linkMax), speed)
    const target = Math.max(4, Math.round(max * 0.45))
    acc += target * (1000 / 60) * (100 / speed)
    offsets.push(acc)
  }
  return { countInBeats: 3, beatMs, stepOffsetsMs: offsets }
}
