import { dash, type MoveData } from './frameData'
import type { GameId } from '../engine/types'

export type FrameCellKind =
  | 'startup'
  | 'active'
  | 'gap'
  | 'recovery'
  | 'landing'
  | 'unknown'
  | 'projectile'
  | 'armor'
  | 'flash'
  | 'stun-hit'
  | 'stun-block'
  | 'empty'

export interface FrameCell {
  kind: FrameCellKind
  hatched: boolean
  label?: string
  tooltip?: string
}

export interface ParsedMoveFrames {
  startupListed: number | null
  startupCells: number
  firstActiveIndex: number
  firstActiveFrame: number | null
  activeCells: number | null
  recoveryCells: number | null
  recoveryDerived: boolean
  recoveryTooltip: string | null
  totalCells: number
  cells: FrameCell[]
  stunCells: FrameCell[]
  onHitLabel: string
  onHitDerived: boolean
  onHitTooltip: string | null
  onBlockLabel: string
  cancelTags: string[]
  cancelLabel: string
  flashTag: string | null
  altTags: string[]
  unknownActive: boolean
  printedStartup: string
}

export function activeHeaderDisplay(
  move: MoveData | null,
  parsed: ParsedMoveFrames,
): { label: string; tooltip: string | null } {
  if (!move) return { label: '—', tooltip: null }
  const listed = move.active && move.active.trim() && move.active.trim() !== '-' ? move.active.trim() : null
  if (listed) return { label: listed, tooltip: null }
  if (parsed.activeCells !== null && !parsed.unknownActive) {
    const source = move.startup?.trim()
    return {
      label: String(parsed.activeCells),
      tooltip: source ? `Derived from ${source}` : 'Derived from startup',
    }
  }
  return { label: '—', tooltip: null }
}

export function sf6MeterTotal(startup: number, active: number, recovery: number): number {
  return Math.max(0, startup - 1) + active + recovery
}

function cell(kind: FrameCellKind, hatched = false, label?: string, tooltip?: string): FrameCell {
  return { kind, hatched, label, tooltip }
}

function repeat(count: number, kind: FrameCellKind, hatched = false, label?: string, tooltip?: string): FrameCell[] {
  const n = Math.max(0, count)
  return Array.from({ length: n }, () => cell(kind, hatched, label, tooltip))
}

function firstInt(value: string | null | undefined): number | null {
  if (!value) return null
  const match = String(value).match(/-?\d+/)
  if (!match) return null
  const n = Number(match[0])
  return Number.isFinite(n) ? n : null
}

function listedAdvantage(value: string | null | undefined): string {
  if (value == null || !String(value).trim() || String(value).trim() === '-') return '—'
  return String(value).trim()
}

function parseCancelTags(cancel: string | null | undefined): string[] {
  if (!cancel || cancel.trim() === '' || cancel.trim() === '-') return []
  return cancel
    .split(/[,/|]+|\s+/)
    .map((part) => part.trim())
    .filter((part) => part && part !== '-' && !/^cancelable:?$/i.test(part))
}

function extractFlashTag(startup: string | null): string | null {
  if (!startup) return null
  const flash = startup.match(/\((\d+)\s*Flash\)/i) ?? startup.match(/(\d+)\s*Flash/i)
  return flash ? flash[0].replace(/[()]/g, '').trim() : null
}

function extractAltTags(...fields: Array<string | null | undefined>): string[] {
  const tags: string[] = []
  for (const field of fields) {
    if (!field) continue
    for (const match of field.matchAll(/\[(\d+)\]/g)) tags.push(`[${match[1]}]`)
    for (const match of field.matchAll(/(\d+)\((\d+)\)/g)) {
      if (field === fields[0] || field === fields[2]) tags.push(`${match[1]}(${match[2]})`)
    }
  }
  return tags
}

function stripFlash(startup: string): string {
  return startup.replace(/\(\d+\s*Flash\)/gi, '').replace(/\d+\s*Flash/gi, '')
}

function parseStartup(startup: string | null, gameId?: GameId): {
  listed: number | null
  cells: FrameCell[]
  flashTag: string | null
  plusFlash: number | null
  rangeMax: number | null
} {
  const flashTag = extractFlashTag(startup)
  if (!startup || !startup.trim() || startup.trim() === '-') {
    return { listed: null, cells: [], flashTag, plusFlash: null, rangeMax: null }
  }
  const cleaned = stripFlash(startup)
  const listed = firstInt(cleaned.replace(/^i/i, ''))
  if (listed === null) {
    return {
      listed: null,
      cells: repeat(2, 'unknown', true, '?', 'startup not listed as an exact frame count'),
      flashTag,
      plusFlash: null,
      rangeMax: null,
    }
  }
  const startupCells = Math.max(0, listed - 1)
  const cells = repeat(startupCells, 'startup', false, String(startupCells))
  const range = cleaned.match(/(\d+)\s*[~～-]\s*(\d+)/)
  const rangeMax = range ? Number(range[2]) : null
  if (gameId !== 'tekken8' && rangeMax !== null && rangeMax > listed) {
    cells.push(...repeat(rangeMax - listed, 'startup', true, `${listed}~${rangeMax}`, 'startup range'))
  }
  const plus = cleaned.match(/(\d+)\s*\+\s*(\d+)/)
  const plusFlash = plus ? Number(plus[2]) : null
  if (plusFlash !== null && plusFlash > 0 && !flashTag) {
    cells.push(...repeat(plusFlash, 'flash', true, `(+${plusFlash})`, 'super flash'))
  }
  return { listed, cells, flashTag, plusFlash, rangeMax }
}

function isUnknownActiveToken(active: string): boolean {
  return /until\s*(land|landing|hit|l)\b|^p$|^projectile$/i.test(active.trim())
}

function tekkenActiveFromStartup(startup: string | null): { cells: FrameCell[]; exact: number } | null {
  if (!startup) return null
  const match = startup.match(/i\s*(\d+)(?:\s*[~～]\s*(\d+))?/i)
  if (!match) return null
  const start = Number(match[1])
  const end = match[2] ? Number(match[2]) : start
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null
  const count = end - start + 1
  return {
    cells: repeat(count, 'active', false, undefined, 'from iN~M'),
    exact: count,
  }
}

function parseAttackLevel(move: MoveData, gameId?: GameId): number | null {
  if (gameId !== 'bbcf' && gameId !== 'dbfz') return null
  const blob = `${move.notes ?? ''} ${move.guard ?? ''} ${move.cancel ?? ''} ${move.name ?? ''}`
  const match =
    blob.match(/\battack\s*level\s*[:.]?\s*(?:lv\.?\s*)?([0-5])\b/i) ??
    blob.match(/\blv\.?\s*([0-5])\b/i)
  if (!match) return null
  const level = Number(match[1])
  if (gameId === 'bbcf' && level >= 0 && level <= 5) return level
  if (gameId === 'dbfz' && level >= 0 && level <= 4) return level
  return null
}

function formatAdvantage(n: number): string {
  if (n > 0) return `+${n}`
  return String(n)
}

function deriveOnHit(move: MoveData, gameId?: GameId): { label: string; derived: boolean; tooltip: string | null } {
  const listed = listedAdvantage(move.onHit)
  if (listed !== '—') return { label: listed, derived: false, tooltip: null }
  const level = parseAttackLevel(move, gameId)
  const block = advantageNumber(move.onBlock)
  if (level === null || block === null) return { label: '—', derived: false, tooltip: null }
  if (gameId === 'bbcf') {
    return { label: formatAdvantage(block + 1), derived: true, tooltip: 'derived from Attack Level' }
  }
  if (gameId === 'dbfz') {
    const deltas = [3, 5, 3, 5, 7]
    return {
      label: formatAdvantage(block + (deltas[level] ?? 0)),
      derived: true,
      tooltip: 'derived from Attack Level',
    }
  }
  return { label: '—', derived: false, tooltip: null }
}

function parseActive(
  active: string | null,
  gameId?: GameId,
  startup?: string | null,
): { cells: FrameCell[]; exact: number | null; unknown: boolean } {
  if (active == null || !String(active).trim() || String(active).trim() === '-') {
    if (gameId === 'tekken8') {
      const derived = tekkenActiveFromStartup(startup ?? null)
      if (derived) return { cells: derived.cells, exact: derived.exact, unknown: false }
    }
    return {
      cells: repeat(2, 'unknown', true, '?', 'active frames not listed'),
      exact: null,
      unknown: true,
    }
  }
  const raw = String(active).trim()
  if (isUnknownActiveToken(raw) || /until\s*(land|landing|hit|l)/i.test(raw) || /^p\b/i.test(raw) || /projectile/i.test(raw)) {
    const projectile = /^p$|^projectile$/i.test(raw) || /projectile/i.test(raw)
    return {
      cells: repeat(3, projectile ? 'projectile' : 'unknown', true, raw, raw),
      exact: null,
      unknown: true,
    }
  }

  const cells: FrameCell[] = []
  let i = 0
  let sawUnknown = false
  let exact = 0
  const text = raw.replace(/×/g, 'x')
  while (i < text.length) {
    const ch = text[i]
    if (ch === ' ' || ch === '/') {
      i += 1
      continue
    }
    if (ch === ',') {
      cells.push(cell('gap', true, '?', 'unlisted gap between listed hits'))
      sawUnknown = true
      i += 1
      continue
    }
    if (/\d/.test(ch)) {
      let j = i
      while (j < text.length && /\d/.test(text[j])) j += 1
      const n = Number(text.slice(i, j))
      i = j
      while (text[i] === ' ') i += 1
      if (text[i] === '(') {
        const close = text.indexOf(')', i)
        const inner = close >= 0 ? text.slice(i + 1, close) : text.slice(i + 1)
        const gap = firstInt(inner)
        cells.push(...repeat(n, 'active'))
        exact += n
        if (gap !== null) {
          cells.push(...repeat(gap, 'gap', false, String(gap)))
        } else {
          cells.push(cell('gap', true, '?', inner || '?'))
          sawUnknown = true
        }
        i = close >= 0 ? close + 1 : text.length
        continue
      }
      cells.push(...repeat(n, 'active'))
      exact += n
      continue
    }
    sawUnknown = true
    i += 1
  }
  if (cells.length === 0) {
    return {
      cells: repeat(2, 'unknown', true, '?', raw),
      exact: null,
      unknown: true,
    }
  }
  return { cells, exact: sawUnknown ? null : exact, unknown: sawUnknown }
}

function parseTotalToken(value: string | null | undefined): number | null {
  if (!value) return null
  const match = String(value).match(/total\s*:?\s*(\d+)/i)
  if (!match) return null
  return Number(match[1])
}

function parseRecovery(
  recovery: string | null,
  totalField: string | null,
  startupListed: number | null,
  activeExact: number | null,
): { cells: FrameCell[]; exact: number | null; derived: boolean; tooltip: string | null } {
  const total = parseTotalToken(recovery) ?? parseTotalToken(totalField)
  if (total !== null) {
    if (startupListed !== null && activeExact !== null) {
      const derived = total - Math.max(0, startupListed - 1) - activeExact
      if (derived >= 0) {
        return {
          cells: repeat(derived, 'recovery', true, String(derived), 'derived from Total'),
          exact: derived,
          derived: true,
          tooltip: 'derived from Total',
        }
      }
    }
    return {
      cells: repeat(2, 'unknown', true, '—', 'recovery cannot be derived from Total'),
      exact: null,
      derived: false,
      tooltip: 'derived from Total',
    }
  }

  if (!recovery || !recovery.trim() || recovery.trim() === '-') {
    return {
      cells: repeat(2, 'unknown', true, '?', 'recovery not listed'),
      exact: null,
      derived: false,
      tooltip: null,
    }
  }

  const raw = recovery.trim()
  if (/until\s*(land|landing|l)\b/i.test(raw) && !/\+\s*\d+/.test(raw) && !/\d+\s*land/i.test(raw)) {
    return {
      cells: repeat(3, 'landing', true, raw, raw),
      exact: null,
      derived: false,
      tooltip: raw,
    }
  }

  const untilPlus = raw.match(/until\s*(?:land(?:ing)?|l)\s*\+?\s*(\d+)/i)
  if (untilPlus) {
    const n = Number(untilPlus[1])
    return {
      cells: [...repeat(3, 'landing', true, 'Until L', raw), ...repeat(n, 'landing', true, `+${n}`, raw)],
      exact: null,
      derived: false,
      tooltip: raw,
    }
  }

  const landSplit = raw.match(/(\d+)\s*\+\s*(\d+)\s*land/i) ?? raw.match(/(\d+)\s*land/i)
  if (landSplit) {
    const ground = Number(landSplit[1])
    const tail = landSplit[2] ? Number(landSplit[2]) : 3
    return {
      cells: [...repeat(ground, 'recovery'), ...repeat(tail, 'landing', true, 'land', raw)],
      exact: landSplit[2] ? ground + tail : null,
      derived: false,
      tooltip: raw,
    }
  }

  const afterLand = raw.match(/(\d+)\s*\+\s*after landing\s*(\d+)/i)
  if (afterLand) {
    return {
      cells: [
        ...repeat(Number(afterLand[1]), 'recovery'),
        ...repeat(Number(afterLand[2]), 'landing', true, 'land', raw),
      ],
      exact: Number(afterLand[1]) + Number(afterLand[2]),
      derived: false,
      tooltip: raw,
    }
  }

  const listed = firstInt(raw.replace(/^r/i, ''))
  if (listed === null) {
    return {
      cells: repeat(2, 'unknown', true, '?', raw),
      exact: null,
      derived: false,
      tooltip: raw,
    }
  }
  return { cells: repeat(listed, 'recovery'), exact: listed, derived: false, tooltip: null }
}

function advantageNumber(value: string | null | undefined): number | null {
  if (value == null) return null
  const text = String(value).trim()
  if (!text || text === '-' || text === '—') return null
  const match = text.match(/[+-]?\d+/)
  if (!match) return null
  const n = Number(match[0])
  return Number.isFinite(n) ? n : null
}

function buildStunCells(
  parsedStartupLen: number,
  recoveryExact: number | null,
  activeExact: number | null,
  onHit: string | null,
  onBlock: string | null,
): FrameCell[] {
  if (onHit == null && onBlock == null) return []
  const hitAdv = advantageNumber(onHit)
  const blockAdv = advantageNumber(onBlock)
  if (hitAdv === null && blockAdv === null) return []
  if (activeExact === null || recoveryExact === null) return []
  const useBlock = hitAdv === null && blockAdv !== null
  const adv = useBlock ? blockAdv! : hitAdv!
  const stun = Math.max(0, Math.max(0, activeExact - 1) + recoveryExact + adv)
  const kind: FrameCellKind = useBlock ? 'stun-block' : 'stun-hit'
  return [...repeat(parsedStartupLen, 'empty'), ...repeat(stun, kind, useBlock)]
}

export function parseMoveFrames(move: MoveData | null, gameId?: GameId): ParsedMoveFrames {
  if (!move) {
    return {
      startupListed: null,
      startupCells: 0,
      firstActiveIndex: 0,
      firstActiveFrame: null,
      activeCells: null,
      recoveryCells: null,
      recoveryDerived: false,
      recoveryTooltip: null,
      totalCells: 1,
      cells: [cell('unknown', true, '—')],
      stunCells: [],
      onHitLabel: '—',
      onHitDerived: false,
      onHitTooltip: null,
      onBlockLabel: '—',
      cancelTags: [],
      cancelLabel: '',
      flashTag: null,
      altTags: [],
      unknownActive: true,
      printedStartup: '—',
    }
  }

  const startup = parseStartup(move.startup, gameId)
  const active = parseActive(move.active, gameId, move.startup)
  const recovery = parseRecovery(move.recovery, move.total, startup.listed, active.exact)
  const cells = [...startup.cells, ...active.cells, ...recovery.cells]
  const firstActiveIndex = startup.cells.length
  const cancelTags = parseCancelTags(move.cancel)
  const derivedHit = deriveOnHit(move, gameId)
  const onHitLabel = derivedHit.label
  const onBlockLabel = listedAdvantage(move.onBlock)
  const stunCells =
    onHitLabel === '—'
      ? []
      : buildStunCells(
          firstActiveIndex,
          recovery.exact,
          active.exact,
          onHitLabel,
          move.onBlock,
        )

  return {
    startupListed: startup.listed,
    startupCells: startup.listed === null ? 0 : Math.max(0, startup.listed - 1),
    firstActiveIndex,
    firstActiveFrame: startup.listed,
    activeCells: active.exact,
    recoveryCells: recovery.exact,
    recoveryDerived: recovery.derived,
    recoveryTooltip: recovery.tooltip,
    totalCells: Math.max(1, cells.length),
    cells,
    stunCells,
    onHitLabel,
    onHitDerived: derivedHit.derived,
    onHitTooltip: derivedHit.tooltip,
    onBlockLabel,
    cancelTags,
    cancelLabel: cancelTags.length ? `Cancelable: ${cancelTags.join(' / ')}` : '',
    flashTag: startup.flashTag,
    altTags: extractAltTags(move.startup, move.active, move.recovery),
    unknownActive: active.unknown,
    printedStartup: startup.listed === null ? dash(move.startup) : String(Math.max(0, startup.listed - 1)),
  }
}

const ARROW_TO_NUMPAD: Record<string, string> = {
  '↓': '2',
  '↙': '1',
  '←': '4',
  '↖': '7',
  '↑': '8',
  '↗': '9',
  '→': '6',
  '↘': '3',
}

export function normalizeMoveKey(value: string): string {
  let text = value.trim()
  for (const [arrow, digit] of Object.entries(ARROW_TO_NUMPAD)) {
    text = text.split(arrow).join(digit)
  }
  text = text
    .replace(/\bcr\.?/gi, '2')
    .replace(/\bcrouch(?:ing)?\b/gi, '2')
    .replace(/\bst\.?/gi, '5')
    .replace(/\bstand(?:ing)?\b/gi, '5')
    .replace(/\bcl\.?/gi, '5')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
  return text
}

export function findMoveForStep(
  moves: MoveData[],
  notation: string,
  name?: string,
): MoveData | null {
  const keys = [normalizeMoveKey(notation), normalizeMoveKey(name ?? '')].filter(Boolean)
  if (keys.length === 0) return null
  const scored = moves
    .map((move) => {
      const moveKeys = [normalizeMoveKey(move.notation), normalizeMoveKey(move.name)].filter(Boolean)
      let score = 0
      for (const key of keys) {
        for (const moveKey of moveKeys) {
          if (key === moveKey) score = Math.max(score, 100)
          else if (key.endsWith(moveKey) || moveKey.endsWith(key)) score = Math.max(score, 80)
          else if (key.includes(moveKey) || moveKey.includes(key)) score = Math.max(score, 40)
        }
      }
      return { move, score }
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.move.notation.length - b.move.notation.length)
  return scored[0]?.move ?? null
}
