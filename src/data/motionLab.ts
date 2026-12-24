import type { GameId, TrialDef, TrialStep } from '../engine/types'

function drill(
  id: string,
  name: string,
  summary: string,
  steps: TrialStep[],
): TrialDef {
  return {
    id,
    name,
    difficulty: 'Easy',
    summary,
    steps,
    streakGoal: 10,
  }
}

function twoxkoLab(): TrialDef[] {
  return [
    drill('lab-5s1', 'Neutral special', '5S1, 10 clean reps.', [
      { id: 'a', name: '5S1', notation: '5S1', motion: 'none', buttons: ['S1'], dirNeed: 'neutral' },
    ]),
    drill('lab-6s1', 'Forward special', '6S1 directional special.', [
      { id: 'a', name: '6S1', notation: '6S1', motion: 'none', buttons: ['S1'], dirNeed: 'forward' },
    ]),
    drill('lab-4s1', 'Back special', '4S1 directional special.', [
      { id: 'a', name: '4S1', notation: '4S1', motion: 'none', buttons: ['S1'], dirNeed: 'back' },
    ]),
    drill('lab-2s1', 'Down special 1', '2S1 directional special.', [
      { id: 'a', name: '2S1', notation: '2S1', motion: 'none', buttons: ['S1'], dirNeed: 'down' },
    ]),
    drill('lab-2s2', 'Down special', '2S2 directional special.', [
      { id: 'a', name: '2S2', notation: '2S2', motion: 'none', buttons: ['S2'], dirNeed: 'down' },
    ]),
    drill('lab-5s2', 'Neutral special 2', '5S2 directional special.', [
      { id: 'a', name: '5S2', notation: '5S2', motion: 'none', buttons: ['S2'], dirNeed: 'neutral' },
    ]),
    drill('lab-js1', 'Air special', 'Jump, then j.S1.', [
      { id: 'a', name: 'Jump', notation: '8', motion: 'none', buttons: [], kind: 'jump', dirNeed: 'up' },
      { id: 'b', name: 'j.S1', notation: 'j.S1', motion: 'none', buttons: ['S1'], air: 'air' },
    ]),
    drill('lab-dash', 'Forward dash', '66 or the Dash button.', [
      { id: 'a', name: 'Dash', notation: '66', motion: 'none', buttons: [], dash: true },
    ]),
    drill('lab-jc', 'Jump cancel', '2H launcher into 9 jump-cancel and j.H.', [
      { id: 'a', name: '2H', notation: '2H', motion: 'none', buttons: ['H'], dirNeed: 'down', launch: true },
      { id: 'b', name: 'Jump cancel', notation: '9 jc', motion: 'none', buttons: [], kind: 'jump', dirNeed: 'up' },
      { id: 'c', name: 'j.H', notation: 'j.H', motion: 'none', buttons: ['H'], air: 'air' },
    ]),
    drill('lab-eu', 'Follow-up timing', '6S1~L~M, same cadence as Vi Electric Upper.', [
      { id: 'a', name: '6S1', notation: '6S1', motion: 'none', buttons: ['S1'], dirNeed: 'forward' },
      { id: 'b', name: 'L', notation: '~L', motion: 'none', buttons: ['L'], windowMax: 12 },
      { id: 'c', name: 'M', notation: '~M', motion: 'none', buttons: ['M'], windowMax: 12 },
    ]),
    drill('lab-super1', 'Super 1', 'S1 + L/M/H.', [
      { id: 'a', name: 'Super 1', notation: 'S1 + M', motion: 'none', buttons: ['SUPER1'] },
    ]),
    drill('lab-super2', 'Super 2', 'S2 + L/M/H.', [
      { id: 'a', name: 'Super 2', notation: 'S2 + H', motion: 'none', buttons: ['SUPER2'] },
    ]),
    drill('lab-ult', 'Ultimate', 'S1 + S2.', [
      { id: 'a', name: 'Ultimate', notation: 'S1 + S2', motion: 'none', buttons: ['ULT'] },
    ]),
    drill('lab-assist', 'Assist call', '6T forward assist.', [
      { id: 'a', name: 'Assist', notation: '6T', motion: 'none', buttons: ['T'], dirNeed: 'forward' },
    ]),
  ]
}

export function motionLabTrials(game: GameId): TrialDef[] {
  if (game === '2xko') return twoxkoLab()
  const punch =
    game === 'tekken8' || game === 'mk1'
      ? '2'
      : game === 'strive'
        ? 'P'
        : game === 'cotw' || game === 'usf4'
          ? game === 'usf4'
            ? 'MP'
            : 'HP'
          : game === 'bbcf' || game === 'mbtl'
            ? 'B'
            : game === 'dbfz' || game === 'umvc3' || game === 'tokon'
              ? 'M'
              : 'MP'
  const kick =
    game === 'tekken8' || game === 'mk1'
      ? '4'
      : game === 'strive'
        ? 'K'
        : game === 'cotw'
          ? 'HK'
          : game === 'usf4'
            ? 'MK'
            : game === 'bbcf' || game === 'mbtl'
              ? 'C'
              : game === 'dbfz' || game === 'umvc3' || game === 'tokon'
                ? 'H'
                : 'MK'
  const ewgfBtn = game === 'tekken8' || game === 'mk1' ? '2' : punch

  return [
    drill('lab-qcf', 'Quarter-circle forward', '↓↘→ + button, 10 clean reps.', [
      {
        id: 'a',
        name: 'QCF',
        notation: `↓↘→ + ${punch}`,
        motion: 'qcf',
        buttons: [punch],
      },
    ]),
    drill('lab-qcb', 'Quarter-circle back', '↓↙← + button, 10 clean reps.', [
      {
        id: 'a',
        name: 'QCB',
        notation: `↓↙← + ${kick}`,
        motion: 'qcb',
        buttons: [kick],
      },
    ]),
    drill('lab-dp', 'Dragon punch', '→↓↘ + button.', [
      {
        id: 'a',
        name: 'DP',
        notation: `→↓↘ + ${punch}`,
        motion: 'dp',
        buttons: [punch],
      },
    ]),
    drill('lab-hcf', 'Half-circle forward', '←↙↓↘→ + button.', [
      {
        id: 'a',
        name: 'HCF',
        notation: `←↙↓↘→ + ${kick}`,
        motion: 'hcf',
        buttons: [kick],
      },
    ]),
    drill('lab-charge-back', 'Charge back', 'Hold ← 50f, then → + button.', [
      {
        id: 'a',
        name: 'Charge Back',
        notation: `[← 50f] → + ${punch}`,
        motion: 'chargeBack',
        buttons: [punch],
        chargeDir: 'back',
        chargeFrames: 50,
      },
    ]),
    drill('lab-charge-down', 'Charge down', 'Hold ↓ 30f, then ↑ + button.', [
      {
        id: 'a',
        name: 'Charge Down',
        notation: `[↓ 30f] ↑ + ${kick}`,
        motion: 'chargeDown',
        buttons: [kick],
        chargeDir: 'down',
        chargeFrames: 30,
      },
    ]),
    drill('lab-dd', 'Double down', '↓↓ + button.', [
      {
        id: 'a',
        name: 'Double Down',
        notation: `↓↓ + ${kick}`,
        motion: 'dd',
        buttons: [kick],
      },
    ]),
    drill('lab-ewgf', 'EWGF just-frame', '→ ★ ↓ ↘ and button on the same frame.', [
      {
        id: 'a',
        name: 'EWGF',
        notation: `→ ★ ↓ ↘ + ${ewgfBtn}`,
        motion: 'ewgf',
        buttons: [ewgfBtn],
        justFrame: true,
      },
    ]),
    drill('lab-qcf2', 'Double quarter-circle', '↓↘→↓↘→ + button.', [
      {
        id: 'a',
        name: 'Double QCF',
        notation: `↓↘→↓↘→ + ${kick}`,
        motion: 'qcf2',
        buttons: [kick],
      },
    ]),
  ]
}
