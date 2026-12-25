import type { CharacterDef, GameDef, TrialDef, TrialStep } from '../engine/types'
import type { MoveData } from './frameData'
import { parseMoveStep } from './notation'
import { isFlagshipGame } from './gameTier'
import { formatCharacterDisplayName } from './characterName'

function stepFromMove(game: GameDef, move: MoveData, id: string): TrialStep {
  return { ...parseMoveStep(game, move.notation, move.name), id }
}

function pick(
  moves: MoveData[],
  pred: (m: MoveData) => boolean,
  fallback?: MoveData,
): MoveData | undefined {
  return moves.find(pred) ?? fallback
}

function trial(
  id: string,
  name: string,
  difficulty: TrialDef['difficulty'],
  summary: string,
  steps: TrialStep[],
): TrialDef {
  return { id, name, difficulty, summary, steps }
}

export function generateTrials(
  game: GameDef,
  characterId: string,
  characterName: string,
  moves: MoveData[],
): TrialDef[] {
  if (moves.length === 0) {
    const fallback = parseMoveStep(game, game.buttons[0]?.short ?? 'A', 'Starter input')
    return [
      trial(
        `${characterId}-starter`,
        'Starter input',
        'Beginner',
        `No wiki move list is loaded for ${characterName} yet. Drill a basic attack input.`,
        [{ ...fallback, id: 'a' }],
      ),
    ]
  }

  const light =
    pick(moves, (m) => m.category === 'normal' && /^(5|st\.?|cl\.?)?[labp]|5l|2l|lp|5p|1$/i.test(m.notation)) ??
    pick(moves, (m) => m.category === 'normal') ??
    moves[0]
  const low =
    pick(moves, (m) => m.category === 'normal' && /^(2|cr)/i.test(m.notation)) ?? light
  const heavy =
    pick(moves, (m) => m.category === 'normal' && /(hp|hk|h$|5h|c$|d$|2$|4$)/i.test(m.notation)) ??
    light
  const special = pick(moves, (m) => m.category === 'special')
  const superMove = pick(moves, (m) => m.category === 'super')
  const unique = pick(moves, (m) => m.category === 'unique')

  const trials: TrialDef[] = [
    trial(
      `${characterId}-n1`,
      `${light.name} drill`,
      'Beginner',
      `Execute ${light.notation} from ${characterName}'s wiki move list.`,
      [stepFromMove(game, light, 'a')],
    ),
    trial(
      `${characterId}-n2`,
      `${low.name} confirm`,
      'Easy',
      `Plant ${low.notation}, a real listed normal.`,
      [stepFromMove(game, low, 'a')],
    ),
  ]

  if (special) {
    trials.push(
      trial(
        `${characterId}-sp`,
        `${low.name} > ${special.name}`,
        'Medium',
        `Cancel or link ${low.notation} into ${special.notation}.`,
        [stepFromMove(game, low, 'a'), stepFromMove(game, special, 'b')],
      ),
    )
  } else if (unique) {
    trials.push(
      trial(
        `${characterId}-uq`,
        unique.name,
        'Medium',
        `Drill unique/command normal ${unique.notation}.`,
        [stepFromMove(game, unique, 'a')],
      ),
    )
  }

  if (special && heavy) {
    trials.push(
      trial(
        `${characterId}-bnb`,
        `${characterName} BnB`,
        'BnB',
        `${heavy.notation} into ${special.notation} using listed moves only.`,
        [stepFromMove(game, heavy, 'a'), stepFromMove(game, special, 'b')],
      ),
    )
  }

  if (superMove) {
    trials.push(
      trial(
        `${characterId}-su`,
        superMove.name,
        'Hard',
        `Execute listed super/overdrive ${superMove.notation}.`,
        [stepFromMove(game, superMove, 'a')],
      ),
    )
  }

  return trials
}

export function mergeRoster(
  game: GameDef,
  remote: { id: string; name: string }[],
  tuned: CharacterDef[],
  _movesById: Record<string, MoveData[]>,
): CharacterDef[] {
  const tunedMap = new Map(tuned.map((c) => [c.id, c]))
  const seen = new Set<string>()
  const out: CharacterDef[] = []
  const keepTrials = isFlagshipGame(game.id)

  for (const entry of remote) {
    seen.add(entry.id)
    const existing = tunedMap.get(entry.id)
    out.push({
      id: entry.id,
      name: formatCharacterDisplayName(existing?.name ?? entry.name),
      trials: keepTrials && existing?.trials?.length ? existing.trials : [],
    })
  }

  for (const extra of tuned) {
    if (!seen.has(extra.id)) {
      out.push(
        keepTrials
          ? { ...extra, name: formatCharacterDisplayName(extra.name) }
          : { ...extra, name: formatCharacterDisplayName(extra.name), trials: [] },
      )
    }
  }

  return (out.length ? out : tuned).map((c) => ({ ...c, name: formatCharacterDisplayName(c.name) }))
}
