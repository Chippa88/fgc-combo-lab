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

export function motionLabTrials(game: GameId): TrialDef[] {
  const punch = game === 'tekken8' ? '2' : game === 'strive' ? 'P' : game === 'cotw' ? 'HP' : 'MP'
  const kick = game === 'tekken8' ? '4' : game === 'strive' ? 'K' : game === 'cotw' ? 'HK' : 'MK'
  const ewgfBtn = game === 'tekken8' ? '2' : punch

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
