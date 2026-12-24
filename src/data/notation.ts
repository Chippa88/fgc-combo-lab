import type { DirNeed, GameDef, MotionId, Stance, TrialStep } from '../engine/types'

const COTW_MAP: Record<string, string> = { A: 'LP', B: 'LK', C: 'HP', D: 'HK', P: 'HP', K: 'HK' }

const USF4_SPECIALS: Record<string, { motion: MotionId; any: 'P' | 'K' | 'PP' | 'KK' }> = {
  hadoken: { motion: 'qcf', any: 'P' },
  'ex hadoken': { motion: 'qcf', any: 'PP' },
  shoryuken: { motion: 'dp', any: 'P' },
  'ex shoryuken': { motion: 'dp', any: 'PP' },
  tatsumaki: { motion: 'qcb', any: 'K' },
  'ex tatsumaki': { motion: 'qcb', any: 'KK' },
  'sonic boom': { motion: 'chargeBack', any: 'P' },
  'ex sonic boom': { motion: 'chargeBack', any: 'PP' },
  'shinku hadoken': { motion: 'qcf2', any: 'P' },
  'metsu hadoken': { motion: 'qcf2', any: 'P' },
}

function motionFromDigits(digits: string): MotionId {
  if (digits.includes('236236') || digits.includes('214214')) return 'qcf2'
  if (digits.includes('623') || digits.includes('421')) return 'dp'
  if (digits.includes('236')) return 'qcf'
  if (digits.includes('214')) return 'qcb'
  if (digits.includes('41236') || digits.includes('1236')) return 'hcf'
  if (digits.includes('63214') || digits.includes('3214')) return 'hcb'
  if (digits.includes('22')) return 'dd'
  return 'none'
}

function dirNeedFromToken(token: string): DirNeed | undefined {
  const t = token.toLowerCase()
  if (t === '4' || t === 'b' || t === 'back') return 'back'
  if (t === '6' || t === 'f' || t === 'forward') return 'forward'
  if (t === '2' || t === 'd' || t === 'down') return 'down'
  if (t === '8' || t === 'u' || t === 'up') return 'up'
  if (t === '3' || t === 'df' || t === 'd/f') return 'df'
  if (t === '1' || t === 'db' || t === 'd/b') return 'db'
  if (t === '5' || t === 'n') return 'neutral'
  return undefined
}

function stanceFromToken(token: string): Stance | undefined {
  const t = token.toLowerCase()
  if (t.startsWith('2') || t.startsWith('cr') || t.startsWith('c.')) return 'crouch'
  if (t.startsWith('5') || t.startsWith('st') || t.startsWith('cl') || t.startsWith('f.')) return 'stand'
  return undefined
}

function extractButtons(game: GameDef, raw: string): string[] {
  const text = raw.toUpperCase().replace(/\s+/g, '')
  const ids = [...game.buttons, ...game.macros].map((b) => b.id)
  const found: string[] = []
  const sorted = [...ids].sort((a, b) => b.length - a.length)
  let rest = text
  while (rest.length) {
    const hit = sorted.find((id) => rest.startsWith(id.toUpperCase()))
    if (hit) {
      found.push(hit)
      rest = rest.slice(hit.length)
      if (rest.startsWith('+')) rest = rest.slice(1)
      continue
    }
    rest = rest.slice(1)
  }
  return found
}

function punchIds(game: GameDef): string[] {
  if (game.id === 'sf6' || game.id === 'usf4') return ['LP', 'MP', 'HP']
  if (game.id === 'cotw') return ['LP', 'HP']
  return game.buttons.filter((b) => /punch|^p$|lp|mp|hp/i.test(`${b.id} ${b.label}`)).map((b) => b.id)
}

function kickIds(game: GameDef): string[] {
  if (game.id === 'sf6' || game.id === 'usf4') return ['LK', 'MK', 'HK']
  if (game.id === 'cotw') return ['LK', 'HK']
  if (game.id === 'mk1') return ['3', '4']
  return game.buttons.filter((b) => /kick|^k$|lk|mk|hk/i.test(`${b.id} ${b.label}`)).map((b) => b.id)
}

function attackIds(game: GameDef): string[] {
  return game.buttons.map((b) => b.id)
}

function genericAny(game: GameDef, compact: string): string[] | undefined {
  const text = compact.toUpperCase()
  if (game.id === 'sf6' || game.id === 'usf4') {
    if (/(^|[^A-Z])PP([^A-Z]|$)/.test(text) || text.endsWith('PP')) return punchIds(game)
    if (/(^|[^A-Z])KK([^A-Z]|$)/.test(text) || text.endsWith('KK')) return kickIds(game)
    if (/[0-9\]D.]P$/.test(text) || text === 'P' || /[^LMH]P$/.test(text) && !/(LP|MP|HP)$/.test(text)) {
      return punchIds(game)
    }
    if (/[0-9\]D.]K$/.test(text) || text === 'K' || (/[^LMH]K$/.test(text) && !/(LK|MK|HK)$/.test(text))) {
      return kickIds(game)
    }
  }
  if (game.id === 'umvc3' && /X/.test(text) && !/[LMHS]/.test(text.replace(/X/g, ''))) {
    return attackIds(game)
  }
  if (game.id === 'mk1' && (text === 'K' || text.endsWith('+K') || text.endsWith(',K'))) {
    return kickIds(game)
  }
  return undefined
}

function cotwButtons(raw: string): string[] {
  const text = raw.toUpperCase()
  const out: string[] = []
  if (text.includes('AC') || (text.includes('A') && text.includes('C') && text.includes('+'))) {
    return ['LP', 'HP']
  }
  if (text.includes('BD')) return ['LK', 'HK']
  for (const ch of text) {
    if (COTW_MAP[ch]) out.push(COTW_MAP[ch])
  }
  return [...new Set(out)]
}

function tekkenButtons(raw: string): string[] {
  const plus = raw.match(/[1-4](?:\+[1-4])+/g)
  if (plus?.length) return plus[plus.length - 1].split('+')
  const last = raw.match(/[1-4](?!.*[1-4])/)
  return last ? [last[0]] : []
}

function mk1Buttons(raw: string): string[] {
  const plus = raw.match(/[1-4](?:\+[1-4]| \+ [1-4])+/)
  if (plus?.length) return plus[plus.length - 1].split(/\s*\+\s*/)
  const first = raw.match(/[1-4]/)
  return first ? [first[0]] : []
}

function mk1Motion(raw: string): MotionId {
  const compact = raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (compact.includes('BFBF') || compact.includes('DBDB')) return 'qcf2'
  if (compact.startsWith('BF') || /(^|[^A-Z])BF/.test(raw.toUpperCase()) || compact.includes('BF')) return 'bf'
  if (compact.startsWith('FB') || compact.includes('FB')) return 'fb'
  if (compact.startsWith('DB') || compact.includes('DB')) return 'qcb'
  if (compact.startsWith('DF') || compact.includes('DFD')) return 'dp'
  return 'none'
}

function usf4Named(game: GameDef, raw: string, name: string): Partial<TrialStep> | null {
  if (game.id !== 'usf4') return null
  const blob = `${raw} ${name}`.toLowerCase()
  const hit = Object.entries(USF4_SPECIALS).find(([key]) => blob.includes(key))
  if (!hit) return null
  const spec = hit[1]
  const strength = raw.toUpperCase().match(/\b(LP|MP|HP|LK|MK|HK|EX)\b/)
  const any =
    spec.any === 'P' || spec.any === 'PP'
      ? punchIds(game)
      : kickIds(game)
  const buttons = strength && strength[1] !== 'EX' ? [strength[1]] : []
  return {
    motion: spec.motion,
    buttons,
    anyButtons: buttons.length ? undefined : any,
    chargeDir: spec.motion === 'chargeBack' ? 'back' : spec.motion === 'chargeDown' ? 'down' : undefined,
    chargeFrames: spec.motion === 'chargeBack' ? 50 : spec.motion === 'chargeDown' ? 30 : undefined,
  }
}

export function parseMoveStep(
  game: GameDef,
  notation: string,
  name: string,
): TrialStep {
  const raw = (notation || name || '').trim()
  const compact = raw.replace(/\s+/g, '')
  const lower = compact.toLowerCase()
  const air = lower.startsWith('j.') || lower.startsWith('jump') || lower.includes('j.')
  let motion: MotionId = 'none'
  let buttons: string[] = []
  let anyButtons: string[] | undefined
  let dirNeed: DirNeed | undefined
  let stance: Stance | undefined
  let justFrame = false
  let chargeDir: TrialStep['chargeDir']
  let chargeFrames: number | undefined

  const named = usf4Named(game, raw, name)
  if (named) {
    motion = named.motion ?? 'none'
    buttons = named.buttons ?? []
    anyButtons = named.anyButtons
    chargeDir = named.chargeDir
    chargeFrames = named.chargeFrames
  } else if (game.id === 'mk1') {
    buttons = mk1Buttons(raw)
    anyButtons = genericAny(game, compact)
    motion = mk1Motion(raw)
    const upper = raw.toUpperCase()
    if (/^D\+|D\+K|^D,/.test(upper) || lower.startsWith('d+')) {
      stance = 'crouch'
      dirNeed = 'down'
    }
    if (upper.startsWith('F+') || upper.startsWith('F ')) dirNeed = 'forward'
    if (upper.startsWith('B+') || upper.startsWith('B ')) dirNeed = 'back'
    if (upper.startsWith('DF') && !upper.startsWith('DFD')) dirNeed = 'df'
    if (upper.startsWith('DB') && motion === 'none') dirNeed = 'db'
  } else if (game.id === 'tekken8') {
    buttons = tekkenButtons(compact)
    if (/f,f|ff\+|f,F/i.test(raw) || lower.startsWith('ff')) motion = 'ff'
    if (/f,n,d,df|ewgf|wind god/i.test(raw) || /f,n,d,df/i.test(compact)) {
      motion = 'ewgf'
      justFrame = /ewgf|electric/i.test(`${raw} ${name}`)
    }
    const dirTok = compact.split('+')[0]?.replace(/,/g, '')
    dirNeed = dirNeedFromToken(dirTok ?? '')
    if (lower.startsWith('df') || lower.includes('d/f')) dirNeed = 'df'
    if (lower.startsWith('db') || lower.includes('d/b')) dirNeed = 'db'
    if (lower.startsWith('f+') || lower.startsWith('f,')) dirNeed = dirNeed ?? 'forward'
    if (lower.startsWith('b+')) dirNeed = 'back'
    if (lower.startsWith('d+') || lower.startsWith('fc')) stance = 'crouch'
  } else if (game.id === 'cotw') {
    buttons = cotwButtons(compact)
    const digits = compact.replace(/[^0-9]/g, '')
    motion = motionFromDigits(digits)
    if (/^2([^0-9]|$)/.test(compact) || lower.startsWith('cr')) {
      stance = 'crouch'
      dirNeed = 'down'
    }
    if (lower.startsWith('cl') || lower.startsWith('f.') || lower.startsWith('st')) stance = 'stand'
  } else if (game.id === '2xko') {
    buttons = extractButtons(game, compact)
    if (lower.includes('5s1') || lower === 's1') dirNeed = 'neutral'
    if (lower.includes('6s1') || lower.includes('6s2') || lower.includes('6t')) dirNeed = 'forward'
    if (lower.includes('4s1') || lower.includes('4t')) dirNeed = 'back'
    if (lower.includes('2s1') || lower.includes('2s2') || lower.includes('2t') || lower.startsWith('2')) {
      dirNeed = 'down'
      stance = 'crouch'
    }
    if (lower.startsWith('5')) stance = 'stand'
  } else {
    buttons = extractButtons(game, compact)
    anyButtons = genericAny(game, compact)
    if (anyButtons?.length) buttons = []
    const digits = compact.replace(/[^0-9]/g, '')
    motion = motionFromDigits(digits)
    if (compact.includes('[4]') || compact.includes('[B]')) motion = 'chargeBack'
    if (compact.includes('[2]') || compact.includes('[D]')) motion = 'chargeDown'
    if (motion === 'none') {
      stance = stanceFromToken(compact)
      if (/^2([^0-9]|$)/.test(compact) || lower.startsWith('crouch') || lower.startsWith('cr')) {
        stance = 'crouch'
        dirNeed = 'down'
      }
      if (compact.startsWith('4')) dirNeed = 'back'
      if (compact.startsWith('6')) dirNeed = 'forward'
      if (compact.startsWith('3')) dirNeed = 'df'
      if (compact.startsWith('1')) dirNeed = 'db'
      if (lower.startsWith('close') || lower.startsWith('far') || lower.startsWith('stand')) stance = 'stand'
    }
  }

  if (!anyButtons?.length && buttons.length === 0 && game.buttons[0]) {
    buttons = [game.buttons[0].id]
  }

  return {
    id: 'drill',
    name: name || raw,
    notation: raw,
    motion,
    buttons,
    anyButtons,
    stance,
    dirNeed,
    justFrame: justFrame || undefined,
    air: air ? 'air' : 'any',
    chargeDir: chargeDir ?? (motion === 'chargeDown' ? 'down' : motion === 'chargeBack' ? 'back' : undefined),
    chargeFrames:
      chargeFrames ??
      (motion === 'chargeDown' ? 30 : motion === 'chargeBack' ? 50 : undefined),
  }
}

export function findMoveByHint<T extends { name: string; notation: string }>(
  moves: T[],
  hints: string[],
): T | undefined {
  const lowerHints = hints.map((h) => h.toLowerCase())
  return moves.find((m) => {
    const blob = `${m.name} ${m.notation}`.toLowerCase()
    return lowerHints.some((h) => blob.includes(h))
  })
}
