import type { CharacterDef, GameDef, TrialDef, TrialStep } from '../engine/types'

function step(
  id: string,
  name: string,
  notation: string,
  partial: Partial<TrialStep> & Pick<TrialStep, 'buttons'>,
): TrialStep {
  return {
    id,
    name,
    notation,
    motion: 'none',
    air: 'any',
    ...partial,
  }
}

function trial(
  id: string,
  name: string,
  difficulty: TrialDef['difficulty'],
  summary: string,
  steps: TrialStep[],
  streakGoal?: number,
): TrialDef {
  return { id, name, difficulty, summary, steps, streakGoal }
}

export const TWOXKO_GAME: GameDef = {
  id: '2xko',
  name: '2XKO',
  shortName: '2XKO',
  buttons: [
    { id: 'L', label: 'Light', short: 'L', color: '#f2c14e' },
    { id: 'M', label: 'Medium', short: 'M', color: '#f08a24' },
    { id: 'H', label: 'Heavy', short: 'H', color: '#e23d3d' },
    { id: 'S1', label: 'Special 1', short: 'S1', color: '#3aa0e8' },
    { id: 'S2', label: 'Special 2', short: 'S2', color: '#7b6cff' },
    { id: 'T', label: 'Tag', short: 'T', color: '#7dce6a' },
  ],
  macros: [
    { id: 'DASH', label: 'Dash', short: 'DASH', color: '#5ad0c8' },
    { id: 'PARRY', label: 'Parry', short: 'PAR', color: '#9ad0ff', chord: ['L', 'M'] },
    { id: 'THROW', label: 'Throw', short: 'TH', color: '#d7c27a', chord: ['M', 'H'] },
    { id: 'SUPER1', label: 'Super 1', short: 'SU1', color: '#ff7a3d', chord: ['S1'], chordAny: ['L', 'M', 'H'] },
    { id: 'SUPER2', label: 'Super 2', short: 'SU2', color: '#ff5d8f', chord: ['S2'], chordAny: ['L', 'M', 'H'] },
    { id: 'ULT', label: 'Ultimate', short: 'ULT', color: '#ffe08a', chord: ['S1', 'S2'] },
  ],
}

const ahri: CharacterDef = {
  id: 'ahri',
  name: 'Ahri',
  trials: [
    trial('ahri-1', 'Beginner BnB', 'Beginner', '5M > 5H > 2H, jump-cancel into the air string.', [
      step('a', '5M', '5M', { buttons: ['M'], stance: 'stand' }),
      step('b', '5H', '5H', { buttons: ['H'], stance: 'stand' }),
      step('c', '2H', '2H', { buttons: ['H'], stance: 'crouch', dirNeed: 'down', launch: true }),
      step('d', 'Jump cancel', '9 jc', { buttons: [], kind: 'jump', dirNeed: 'up', windowMax: 28 }),
      step('e', 'j.M', 'j.M', { buttons: ['M'], air: 'air' }),
      step('f', 'j.H', 'j.H', { buttons: ['H'], air: 'air' }),
      step('g', 'j.S2', 'j.S2', { buttons: ['S2'], air: 'air' }),
    ]),
    trial('ahri-2', 'Spirit Rush route', 'Easy', 'Confirm 5H into 6S2 Spirit Rush, then 7S2 and j.S1.', [
      step('a', '5M', '5M', { buttons: ['M'], stance: 'stand' }),
      step('b', '5H', '5H', { buttons: ['H'], stance: 'stand' }),
      step('c', 'Spirit Rush', '6S2', { buttons: ['S2'], dirNeed: 'forward' }),
      step('d', 'Spirit Rush up', '7S2', { buttons: ['S2'], dirNeed: 'up' }),
      step('e', 'j.S1', 'j.S1', { buttons: ['S1'], air: 'air' }),
    ]),
    trial('ahri-3', 'Air dash pickup', 'Medium', 'Spirit Rush into airdash j.H and a grounded 5H.', [
      step('a', '5H', '5H', { buttons: ['H'], stance: 'stand' }),
      step('b', 'Spirit Rush', '6S2', { buttons: ['S2'], dirNeed: 'forward' }),
      step('c', 'Rush up', '7S2', { buttons: ['S2'], dirNeed: 'up' }),
      step('d', 'Airdash', 'j.66', { buttons: [], dash: true, air: 'air', windowMax: 30 }),
      step('e', 'j.H', 'j.H', { buttons: ['H'], air: 'air' }),
      step('f', '5H', '5H', { buttons: ['H'], stance: 'stand', windowMax: 40 }),
    ]),
    trial('ahri-4', 'Super cash-out', 'Hard', 'Far confirm 5S1 > 5S1 > j.S1 into Super 2.', [
      step('a', '5M', '5M', { buttons: ['M'], stance: 'stand' }),
      step('b', '5H', '5H', { buttons: ['H'], stance: 'stand' }),
      step('c', 'Fox-Fire', '5S1', { buttons: ['S1'], dirNeed: 'neutral' }),
      step('d', 'Fox-Fire', '5S1', { buttons: ['S1'], dirNeed: 'neutral' }),
      step('e', 'Jump', '8', { buttons: [], kind: 'jump', dirNeed: 'up' }),
      step('f', 'j.S1', 'j.S1', { buttons: ['S1'], air: 'air' }),
      step('g', 'Super 2', 'S2 + M', { buttons: ['SUPER2'], windowMax: 28 }),
    ]),
    trial('ahri-5', 'Assist / Tag extension', 'BnB', 'Launcher string into 6T assist and Handshake Tag.', [
      step('a', '5M', '5M', { buttons: ['M'], stance: 'stand' }),
      step('b', '5H', '5H', { buttons: ['H'], stance: 'stand' }),
      step('c', '2H', '2H', { buttons: ['H'], dirNeed: 'down', launch: true }),
      step('d', 'Jump cancel', '9 jc', { buttons: [], kind: 'jump', dirNeed: 'up', windowMax: 28 }),
      step('e', 'j.H', 'j.H', { buttons: ['H'], air: 'air' }),
      step('f', 'Assist', '6T', { buttons: ['T'], dirNeed: 'forward', windowMax: 36 }),
      step('g', 'Handshake Tag', 'T', { buttons: ['T'], windowMax: 36 }),
    ]),
  ],
}

const vi: CharacterDef = {
  id: 'vi',
  name: 'Vi',
  trials: [
    trial('vi-1', 'Low confirm', 'Beginner', '2M > M > HH > S1 low confirm.', [
      step('a', '2M', '2M', { buttons: ['M'], stance: 'crouch', dirNeed: 'down' }),
      step('b', '5M', 'M', { buttons: ['M'], stance: 'stand' }),
      step('c', '5H', 'H', { buttons: ['H'], stance: 'stand' }),
      step('d', '5H', 'H', { buttons: ['H'], stance: 'stand' }),
      step('e', 'Vault Breaker', '5S1', { buttons: ['S1'], dirNeed: 'neutral' }),
    ]),
    trial('vi-2', 'Midscreen launcher', 'Easy', '2H jump-cancel, j.M > j.H > S1, Super 2.', [
      step('a', '2M', '2M', { buttons: ['M'], dirNeed: 'down' }),
      step('b', '5H', '5H', { buttons: ['H'], stance: 'stand' }),
      step('c', '2H', '2H', { buttons: ['H'], dirNeed: 'down', launch: true }),
      step('d', 'Jump cancel', '9 jc', { buttons: [], kind: 'jump', dirNeed: 'up', windowMax: 28 }),
      step('e', 'j.M', 'j.M', { buttons: ['M'], air: 'air' }),
      step('f', 'j.H', 'j.H', { buttons: ['H'], air: 'air' }),
      step('g', 'j.S1', 'j.S1', { buttons: ['S1'], air: 'air' }),
      step('h', 'Super 2', 'S2 + H', { buttons: ['SUPER2'], windowMax: 30 }),
    ]),
    trial(
      'vi-3',
      'Electric Upper',
      'Medium',
      '6S1~L~M timing drill. Hit L, then M, right after 6S1.',
      [
        step('a', 'Cease and Desist', '6S1', { buttons: ['S1'], dirNeed: 'forward' }),
        step('b', 'Denting Blow', '6S1~L', { buttons: ['L'], windowMin: 1, windowMax: 12 }),
        step('c', 'Relentless Force', '6S1~L~M', { buttons: ['M'], windowMin: 1, windowMax: 12 }),
      ],
      10,
    ),
    trial('vi-4', 'Double Electric', 'Hard', 'Single Electric Upper into the 6S1~M follow-up.', [
      step('a', '5H', '5H', { buttons: ['H'], stance: 'stand' }),
      step('b', '6S1', '6S1', { buttons: ['S1'], dirNeed: 'forward' }),
      step('c', 'L', '6S1~L', { buttons: ['L'], windowMax: 12 }),
      step('d', 'M', '6S1~L~M', { buttons: ['M'], windowMax: 12 }),
      step('e', '6S1', '6S1', { buttons: ['S1'], dirNeed: 'forward', windowMax: 24 }),
      step('f', 'M', '6S1~M', { buttons: ['M'], windowMax: 12 }),
    ]),
    trial('vi-5', 'Tag launcher BnB', 'BnB', 'Low confirm into 2T tag launcher and an air pickup.', [
      step('a', '2M', '2M', { buttons: ['M'], dirNeed: 'down' }),
      step('b', '5M', 'M', { buttons: ['M'], stance: 'stand' }),
      step('c', '5H', 'H', { buttons: ['H'], stance: 'stand' }),
      step('d', 'Tag launcher', '2T', { buttons: ['T'], dirNeed: 'down', launch: true }),
      step('e', 'Jump cancel', '9 jc', { buttons: [], kind: 'jump', dirNeed: 'up', windowMax: 28 }),
      step('f', 'j.H', 'j.H', { buttons: ['H'], air: 'air' }),
      step('g', 'Super 1', 'S1 + M', { buttons: ['SUPER1'], windowMax: 30 }),
    ]),
  ],
}

const jinx: CharacterDef = {
  id: 'jinx',
  name: 'Jinx',
  trials: [
    trial('jinx-1', 'Zoner confirm', 'Beginner', '5L > 5M > 5H > [S1] > S2.', [
      step('a', '5L', '5L', { buttons: ['L'], stance: 'stand' }),
      step('b', '5M', '5M', { buttons: ['M'], stance: 'stand' }),
      step('c', '5H', '5H', { buttons: ['H'], stance: 'stand' }),
      step('d', 'Zap hold', '[S1]', {
        buttons: ['S1'],
        kind: 'holdButton',
        holdButton: 'S1',
        holdFrames: 16,
        windowMax: 24,
      }),
      step('e', 'Rocket', '5S2', { buttons: ['S2'], dirNeed: 'neutral' }),
    ]),
    trial('jinx-2', 'Launcher BnB', 'Easy', 'Zoning confirm into 2H jump-cancel air ender.', [
      step('a', '5L', '5L', { buttons: ['L'], stance: 'stand' }),
      step('b', '5M', '5M', { buttons: ['M'], stance: 'stand' }),
      step('c', '2H', '2H', { buttons: ['H'], dirNeed: 'down', launch: true }),
      step('d', 'Jump cancel', '9 jc', { buttons: [], kind: 'jump', dirNeed: 'up', windowMax: 28 }),
      step('e', 'j.M', 'j.M', { buttons: ['M'], air: 'air' }),
      step('f', 'j.H', 'j.H', { buttons: ['H'], air: 'air' }),
      step('g', 'j.2H', 'j.2H', { buttons: ['H'], air: 'air', dirNeed: 'down' }),
    ]),
    trial('jinx-3', 'Trap cancel Super', 'Medium', 'S1 hold into S2, then Super 2.', [
      step('a', '5M', '5M', { buttons: ['M'], stance: 'stand' }),
      step('b', '5H', '5H', { buttons: ['H'], stance: 'stand' }),
      step('c', 'Zap hold', '[S1]', {
        buttons: ['S1'],
        kind: 'holdButton',
        holdButton: 'S1',
        holdFrames: 16,
        windowMax: 24,
      }),
      step('d', 'Rocket', 'S2', { buttons: ['S2'] }),
      step('e', 'Super 2', 'S2 + H', { buttons: ['SUPER2'], windowMax: 28 }),
    ]),
    trial('jinx-4', 'Flame Chompers', 'Hard', 'Drop 2S2, then Super 1.', [
      step('a', '5H', '5H', { buttons: ['H'], stance: 'stand' }),
      step('b', 'Chompers', '2S2', { buttons: ['S2'], dirNeed: 'down' }),
      step('c', 'Super 1', 'S1 + M', { buttons: ['SUPER1'], windowMax: 30 }),
    ]),
    trial('jinx-5', 'Assist rocket', 'BnB', 'S2 rocket into 6T assist and Handshake Tag.', [
      step('a', '5M', '5M', { buttons: ['M'], stance: 'stand' }),
      step('b', '5H', '5H', { buttons: ['H'], stance: 'stand' }),
      step('c', 'Rocket', '5S2', { buttons: ['S2'], dirNeed: 'neutral' }),
      step('d', 'Assist', '6T', { buttons: ['T'], dirNeed: 'forward', windowMax: 32 }),
      step('e', 'Handshake Tag', 'T', { buttons: ['T'], windowMax: 36 }),
    ]),
  ],
}

const ekko: CharacterDef = {
  id: 'ekko',
  name: 'Ekko',
  trials: [
    trial('ekko-1', 'Close BnB', 'Beginner', '5M > 2H, jump-cancel, j.M > j.H > j.6S2.', [
      step('a', '5M', '5M', { buttons: ['M'], stance: 'stand' }),
      step('b', '2H', '2H', { buttons: ['H'], dirNeed: 'down', launch: true }),
      step('c', 'Jump cancel', '9 jc', { buttons: [], kind: 'jump', dirNeed: 'up', windowMax: 28 }),
      step('d', 'j.M', 'j.M', { buttons: ['M'], air: 'air' }),
      step('e', 'j.H', 'j.H', { buttons: ['H'], air: 'air' }),
      step('f', 'Timewinder', 'j.6S2', { buttons: ['S2'], air: 'air', dirNeed: 'forward' }),
    ]),
    trial('ekko-2', 'Timewinder confirm', 'Easy', 'Max-range 5M > 5H > 6S2 > 5S2 > Super 1.', [
      step('a', '5M', '5M', { buttons: ['M'], stance: 'stand' }),
      step('b', '5H', '5H', { buttons: ['H'], stance: 'stand' }),
      step('c', 'Timewinder', '6S2', { buttons: ['S2'], dirNeed: 'forward' }),
      step('d', 'Return', '5S2', { buttons: ['S2'], dirNeed: 'neutral' }),
      step('e', 'Super 1', 'S1 + M', { buttons: ['SUPER1'], windowMax: 30 }),
    ]),
    trial('ekko-3', 'Mixup confirm', 'Medium', 'Low 2M into the jump-cancel air route.', [
      step('a', '2M', '2M', { buttons: ['M'], dirNeed: 'down' }),
      step('b', '5M', '5M', { buttons: ['M'], stance: 'stand' }),
      step('c', '2H', '2H', { buttons: ['H'], dirNeed: 'down', launch: true }),
      step('d', 'Jump cancel', '9 jc', { buttons: [], kind: 'jump', dirNeed: 'up', windowMax: 28 }),
      step('e', 'j.H', 'j.H', { buttons: ['H'], air: 'air' }),
      step('f', 'j.6S2', 'j.6S2', { buttons: ['S2'], air: 'air', dirNeed: 'forward' }),
    ]),
    trial('ekko-4', 'Airdash bounce', 'Hard', 'Air string, airdash, then j.6S2 ground bounce.', [
      step('a', '5M', '5M', { buttons: ['M'], stance: 'stand' }),
      step('b', '2H', '2H', { buttons: ['H'], dirNeed: 'down', launch: true }),
      step('c', 'Jump cancel', '9 jc', { buttons: [], kind: 'jump', dirNeed: 'up', windowMax: 28 }),
      step('d', 'j.M', 'j.M', { buttons: ['M'], air: 'air' }),
      step('e', 'j.H', 'j.H', { buttons: ['H'], air: 'air' }),
      step('f', 'Airdash', 'j.66', { buttons: [], dash: true, air: 'air', windowMax: 28 }),
      step('g', 'j.H', 'j.H', { buttons: ['H'], air: 'air' }),
      step('h', 'j.6S2', 'j.6S2', { buttons: ['S2'], air: 'air', dirNeed: 'forward' }),
    ]),
    trial('ekko-5', 'Tag / Assist extension', 'BnB', 'Air bounce into 5M > 5H > 2T, then Handshake Tag.', [
      step('a', '5M', '5M', { buttons: ['M'], stance: 'stand' }),
      step('b', '2H', '2H', { buttons: ['H'], dirNeed: 'down', launch: true }),
      step('c', 'Jump cancel', '9 jc', { buttons: [], kind: 'jump', dirNeed: 'up', windowMax: 28 }),
      step('d', 'j.6S2', 'j.6S2', { buttons: ['S2'], air: 'air', dirNeed: 'forward' }),
      step('e', '5M', '5M', { buttons: ['M'], stance: 'stand', windowMax: 40 }),
      step('f', '5H', '5H', { buttons: ['H'], stance: 'stand' }),
      step('g', 'Tag launcher', '2T', { buttons: ['T'], dirNeed: 'down' }),
      step('h', 'Assist', '4T', { buttons: ['T'], dirNeed: 'back', windowMax: 32 }),
    ]),
  ],
}

export const TWOXKO_ROSTER: CharacterDef[] = [ahri, vi, jinx, ekko]
