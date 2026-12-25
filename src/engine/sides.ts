import type { Dir, DirNeed, MotionId, TrialDef, TrialStep } from './types'

export type PlayerSide = 'p1' | 'p2'

const NUMPAD_MIRROR: Record<number, number> = {
  1: 3,
  2: 2,
  3: 1,
  4: 6,
  5: 5,
  6: 4,
  7: 9,
  8: 8,
  9: 7,
}

const MOTION_MIRROR: Record<MotionId, MotionId> = {
  none: 'none',
  qcf: 'qcb',
  qcb: 'qcf',
  dp: 'rdp',
  rdp: 'dp',
  hcf: 'hcb',
  hcb: 'hcf',
  dd: 'dd',
  ff: 'bb',
  bb: 'ff',
  chargeBack: 'chargeBack',
  chargeDown: 'chargeDown',
  ewgf: 'ewgf',
  qcf2: 'qcf2',
  hcfK: 'hcfK',
  bf: 'fb',
  fb: 'bf',
}

const DIR_MIRROR: Record<DirNeed, DirNeed> = {
  none: 'none',
  back: 'forward',
  forward: 'back',
  down: 'down',
  up: 'up',
  df: 'db',
  db: 'df',
  neutral: 'neutral',
  any: 'any',
}

export function mirrorNumpad(dir: number): number {
  return NUMPAD_MIRROR[dir] ?? dir
}

export function physicalDirection(dir: Dir, side: PlayerSide): Dir {
  return side === 'p2' ? mirrorNumpad(dir) as Dir : dir
}

export function mirrorMotion(motion: MotionId): MotionId {
  if (motion === 'qcf2') return 'qcf2'
  return MOTION_MIRROR[motion] ?? motion
}

export function mirrorDirNeed(need: DirNeed | undefined): DirNeed | undefined {
  if (!need) return need
  return DIR_MIRROR[need] ?? need
}

export function mirrorNotation(notation: string): string {
  const digits = notation.replace(/\[(\d)\]|(\d+)/g, (_full, charged: string | undefined, run: string | undefined) => {
    if (charged) return `[${mirrorNumpad(Number(charged))}]`
    return [...(run ?? '')].map((d) => String(mirrorNumpad(Number(d)))).join('')
  })
  return digits
    .replace(/d\/f/gi, 'd/_f')
    .replace(/d\/b/gi, 'd/f')
    .replace(/d\/_f/gi, 'd/b')
    .replace(/\bdf\b/gi, 'db_tmp')
    .replace(/\bdb\b/gi, 'df')
    .replace(/db_tmp/gi, 'db')
    .replace(/(^|[^A-Za-z])F(?=[+\s,]|$)/g, '$1B_TMP')
    .replace(/(^|[^A-Za-z])B(?=[+\s,]|$)/g, '$1F')
    .replace(/B_TMP/g, 'B')
    .replace(/(^|[^A-Za-z])f(?=[+\s,]|$)/g, '$1b_tmp')
    .replace(/(^|[^A-Za-z])b(?=[+\s,]|$)/g, '$1f')
    .replace(/b_tmp/g, 'b')
}

export function mirrorStep(step: TrialStep): TrialStep {
  const motion = step.motion === 'qcf2'
    ? 'qcf2'
    : mirrorMotion(step.motion)
  let notation = mirrorNotation(step.notation)
  if (step.motion === 'qcf2') {
    notation = step.notation.includes('214214')
      ? step.notation.replace(/214214/g, '236236')
      : step.notation.replace(/236236/g, '214214')
  }
  return {
    ...step,
    notation,
    name: mirrorNotation(step.name),
    motion,
    dirNeed: mirrorDirNeed(step.dirNeed),
    holdDir: mirrorDirNeed(step.holdDir),
    chargeDir: step.chargeDir,
  }
}

export function mirrorTrial(trial: TrialDef, side: PlayerSide): TrialDef {
  if (side === 'p1') return trial
  return {
    ...trial,
    steps: trial.steps.map(mirrorStep),
  }
}

export function nextAlternateSide(side: PlayerSide): PlayerSide {
  return side === 'p1' ? 'p2' : 'p1'
}
