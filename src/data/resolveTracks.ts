import type { GameDef, TrialDef, TrialStep } from '../engine/types'
import type { MoveData } from './frameData'
import { parseMoveStep } from './notation'
import { bnbTracksFor } from './bnbTracks'
import { legendaryTracksFor } from './legendaryTracks'
import {
  GAME_WIKI_SOURCE,
  type BnbTrackEntry,
  type LegendaryTrackEntry,
  type MoveHint,
  type TrackStepHint,
} from './trackTypes'
import type { GameId } from '../engine/types'

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/&gt;/g, '>')
    .replace(/&#0?39;/g, "'")
    .replace(/\$\{justframe\}/g, '')
    .replace(/[^a-z0-9+~,.:[\]()!/-]+/g, '')
}

export function findHintMove(moves: MoveData[], hint: MoveHint): MoveData | undefined {
  const wantNote = normalize(hint.notation)
  const exactNote = moves.find((m) => normalize(m.notation) === wantNote)
  if (exactNote) return exactNote
  if (hint.name) {
    const wantName = hint.name.toLowerCase()
    const exactName = moves.find((m) => m.name.toLowerCase() === wantName)
    if (exactName) return exactName
  }
  return undefined
}

function stepFromHint(
  game: GameDef,
  hint: TrackStepHint,
  move: MoveData | undefined,
): TrialStep {
  const notation = move?.notation ?? hint.notation
  const name = move?.name ?? hint.name ?? hint.notation
  return { ...parseMoveStep(game, notation, name), id: hint.id }
}

export function resolveHints(
  game: GameDef,
  moves: MoveData[],
  steps: TrackStepHint[],
): { steps: TrialStep[]; unresolved: string[] } {
  const unresolved: string[] = []
  const resolved = steps.map((hint) => {
    const move = findHintMove(moves, hint)
    if (!move) unresolved.push(`${hint.notation}${hint.name ? ` / ${hint.name}` : ''}`)
    return stepFromHint(game, hint, move)
  })
  return { steps: resolved, unresolved }
}

export function resolveBnbTrial(
  game: GameDef,
  entry: BnbTrackEntry,
  moves: MoveData[],
): { trial: TrialDef; unresolved: string[] } {
  const { steps, unresolved } = resolveHints(game, moves, entry.steps)
  return {
    unresolved,
    trial: {
      id: entry.trialId,
      name: entry.name,
      difficulty: 'BnB',
      summary: `${entry.summary} Notation from ${GAME_WIKI_SOURCE[entry.gameId]}.`,
      steps,
      streakGoal: 5,
      trackKind: 'bnb',
      gameId: entry.gameId,
      characterId: entry.characterId,
      characterName: entry.characterName,
      wikiSource: GAME_WIKI_SOURCE[entry.gameId],
      tier: entry.tier,
      role: entry.role,
      patchVersion: entry.patchVersion,
      sourceUrl: entry.sourceUrl,
    },
  }
}

export function resolveLegendaryTrial(
  game: GameDef,
  entry: LegendaryTrackEntry,
  moves: MoveData[],
): { trial: TrialDef; unresolved: string[] } {
  const { steps, unresolved } = resolveHints(game, moves, entry.steps)
  return {
    unresolved,
    trial: {
      id: entry.id,
      name: entry.name,
      difficulty: entry.tier,
      summary: entry.summary,
      steps,
      streakGoal: 3,
      trackKind: 'legendary',
      gameId: entry.gameId,
      characterId: entry.characterId,
      characterName: entry.characterName,
      legendaryTier: entry.tier,
      originNote: entry.originNote,
      youtubeQuery: entry.youtubeQuery,
      wikiSource: GAME_WIKI_SOURCE[entry.gameId],
      tier: entry.trialTier,
      role: entry.role,
      patchVersion: entry.patchVersion,
      sourceUrl: entry.sourceUrl,
    },
  }
}

export function resolveGameBnb(
  game: GameDef,
  movesById: Record<string, MoveData[]>,
): TrialDef[] {
  return bnbTracksFor(game.id).map((entry) => resolveBnbTrial(game, entry, movesById[entry.characterId] ?? []).trial)
}

export function resolveGameLegendary(
  game: GameDef,
  movesById: Record<string, MoveData[]>,
): TrialDef[] {
  return legendaryTracksFor(game.id).map(
    (entry) => resolveLegendaryTrial(game, entry, movesById[entry.characterId] ?? []).trial,
  )
}

export function trackCharacterIds(gameId: GameId): string[] {
  const ids = new Set<string>()
  for (const entry of bnbTracksFor(gameId)) ids.add(entry.characterId)
  for (const entry of legendaryTracksFor(gameId)) ids.add(entry.characterId)
  return [...ids]
}
