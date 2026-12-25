import type { Dir, GameDef } from '../engine/types'

export type NotationChip =
  | { kind: 'dir'; dir: Dir; token: string }
  | { kind: 'btn'; id: string; short: string; color: string; token: string }
  | { kind: 'text'; token: string }

const ARROW_DIR: Record<string, Dir> = {
  '↙': 1,
  '↓': 2,
  '↘': 3,
  '←': 4,
  '·': 5,
  '→': 6,
  '↖': 7,
  '↑': 8,
  '↗': 9,
  '1': 1,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
}

const WORD_DIR: Record<string, Dir> = {
  db: 1,
  d: 2,
  df: 3,
  b: 4,
  n: 5,
  f: 6,
  ub: 7,
  u: 8,
  uf: 9,
  downback: 1,
  down: 2,
  downforward: 3,
  back: 4,
  neutral: 5,
  forward: 6,
  upback: 7,
  up: 8,
  upforward: 9,
}

export function parseNotationChips(game: GameDef, notation: string): NotationChip[] {
  const defs = [...game.buttons, ...game.macros]
  const buttonIds = new Set(defs.map((b) => b.id.toUpperCase()))
  const byToken = new Map<string, (typeof defs)[number]>()
  for (const def of defs) {
    byToken.set(def.id.toUpperCase(), def)
    byToken.set(def.short.toUpperCase(), def)
  }

  const raw = notation
    .replace(/\[|\]/g, ' ')
    .replace(/\+/g, ' + ')
    .replace(/>/g, ' ')
    .trim()
  if (!raw) return []

  const pieces = raw.split(/\s+/).filter((p) => p && p !== '+')
  const chips: NotationChip[] = []

  for (const piece of pieces) {
    if (piece === '★' || piece === '*') {
      chips.push({ kind: 'text', token: '★' })
      continue
    }
    if (/^\d+f$/i.test(piece)) {
      chips.push({ kind: 'text', token: piece })
      continue
    }
    const upper = piece.toUpperCase()
    const exactBtn = byToken.get(upper)
    if (exactBtn) {
      chips.push({
        kind: 'btn',
        id: exactBtn.id,
        short: exactBtn.short,
        color: exactBtn.color,
        token: piece,
      })
      continue
    }

    const arrowOnly = [...piece].every((ch) => ARROW_DIR[ch] !== undefined && !/[0-9]/.test(ch))
    if (arrowOnly) {
      for (const ch of piece) {
        chips.push({ kind: 'dir', dir: ARROW_DIR[ch]!, token: ch })
      }
      continue
    }

    const compact = splitCompact(piece, buttonIds, game.id === 'tekken8' || game.id === 'mk1')
    if (compact) {
      for (const part of compact) {
        if (part.kind === 'dir') chips.push(part)
        else {
          const def = byToken.get(part.token.toUpperCase())
          if (def) {
            chips.push({
              kind: 'btn',
              id: def.id,
              short: def.short,
              color: def.color,
              token: part.token,
            })
          } else {
            chips.push({ kind: 'text', token: part.token })
          }
        }
      }
      continue
    }

    const word = WORD_DIR[piece.toLowerCase().replace(/[^a-z]/g, '')]
    if (word) {
      chips.push({ kind: 'dir', dir: word, token: piece })
      continue
    }

    if (ARROW_DIR[piece] && !buttonIds.has(upper)) {
      chips.push({ kind: 'dir', dir: ARROW_DIR[piece]!, token: piece })
      continue
    }

    chips.push({ kind: 'text', token: piece })
  }

  return chips
}

function splitCompact(
  piece: string,
  buttonIds: Set<string>,
  digitsAreButtons: boolean,
): Array<{ kind: 'dir'; dir: Dir; token: string } | { kind: 'btn'; token: string }> | null {
  const ids = [...buttonIds].sort((a, b) => b.length - a.length)
  const out: Array<{ kind: 'dir'; dir: Dir; token: string } | { kind: 'btn'; token: string }> = []
  let rest = piece.toUpperCase()
  let consumed = false
  while (rest.length) {
    const btn = ids.find((id) => rest.startsWith(id))
    if (btn && !(digitsAreButtons && /^[1-9]$/.test(btn) && rest.length > 1 && /[0-9]/.test(rest[1] ?? ''))) {
      out.push({ kind: 'btn', token: btn })
      rest = rest.slice(btn.length)
      consumed = true
      continue
    }
    const ch = rest[0]!
    if (/[1-9]/.test(ch) && !(digitsAreButtons && buttonIds.has(ch) && rest.length === 1)) {
      if (digitsAreButtons && buttonIds.has(ch) && (rest.length === 1 || !/[0-9]/.test(rest[1] ?? ''))) {
        out.push({ kind: 'btn', token: ch })
        rest = rest.slice(1)
        consumed = true
        continue
      }
      out.push({ kind: 'dir', dir: Number(ch) as Dir, token: ch })
      rest = rest.slice(1)
      consumed = true
      continue
    }
    return consumed && out.length > 0 && rest.length === 0 ? out : null
  }
  return consumed ? out : null
}

export const HITBOX_DIR: Record<Dir, string> = {
  1: '↙',
  2: '↓',
  3: '↘',
  4: '←',
  5: '·',
  6: '→',
  7: '↖',
  8: '↑',
  9: '↗',
}

export const LEVERLESS_DIR: Record<Dir, string[]> = {
  1: ['L', 'D'],
  2: ['D'],
  3: ['D', 'R'],
  4: ['L'],
  5: ['N'],
  6: ['R'],
  7: ['L', 'U'],
  8: ['U'],
  9: ['U', 'R'],
}
