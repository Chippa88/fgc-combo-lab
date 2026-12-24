import { parseMoveStep } from './notation'
import { appBaseHref } from './publicUrl'
import type { GameDef, GameId, TrialDef, TrialStep } from '../engine/types'
import { GAME_IDS } from '../engine/types'

export interface ComboSharePayload {
  gameId: GameId
  characterId: string
  name: string
  notation: string
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  const b64 = btoa(bin)
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(text: string): string {
  const padded = text.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((text.length + 3) % 4)
  const bin = atob(padded)
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function parseComboNotation(game: GameDef, notation: string): TrialStep[] {
  const parts = notation
    .split(/\s*>\s*|\s*,\s*/)
    .map((p) => p.trim())
    .filter(Boolean)
  return parts.map((part, i) => {
    const upper = part.toUpperCase()
    if (upper === 'DR' || upper === 'DASH' || upper === '66') {
      return {
        id: `c${i + 1}`,
        name: part,
        notation: part,
        motion: 'ff',
        buttons: [],
        dash: true,
      }
    }
    const step = parseMoveStep(game, part, part)
    return { ...step, id: `c${i + 1}`, name: part, notation: part }
  })
}

export function trialFromNotation(
  game: GameDef,
  name: string,
  notation: string,
  extras?: Partial<TrialDef>,
): TrialDef {
  return {
    id: extras?.id ?? `custom-${Date.now()}`,
    name: name.trim() || 'Custom combo',
    difficulty: extras?.difficulty ?? 'Medium',
    summary: extras?.summary ?? notation,
    steps: parseComboNotation(game, notation),
    gameId: extras?.gameId ?? game.id,
    characterId: extras?.characterId,
    characterName: extras?.characterName,
  }
}

export function encodeComboShare(payload: ComboSharePayload): string {
  return toBase64Url(JSON.stringify(payload))
}

export function decodeComboShare(raw: string): ComboSharePayload | null {
  try {
    const parsed = JSON.parse(fromBase64Url(raw)) as Partial<ComboSharePayload>
    if (!parsed.gameId || !GAME_IDS.includes(parsed.gameId)) return null
    if (!parsed.characterId || !parsed.notation) return null
    return {
      gameId: parsed.gameId,
      characterId: parsed.characterId,
      name: parsed.name?.trim() || 'Shared combo',
      notation: parsed.notation,
    }
  } catch {
    return null
  }
}

export function readComboFromLocation(search = window.location.search): ComboSharePayload | null {
  const raw = new URLSearchParams(search).get('combo')
  if (!raw) return null
  return decodeComboShare(raw)
}

export function comboShareUrl(
  payload: ComboSharePayload,
  origin = window.location.origin,
  pathname = window.location.pathname,
): string {
  const url = new URL(appBaseHref(origin, pathname))
  url.searchParams.set('combo', encodeComboShare(payload))
  return url.toString()
}
