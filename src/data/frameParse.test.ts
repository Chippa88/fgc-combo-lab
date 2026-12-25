import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { MoveData } from './frameData'
import { activeHeaderDisplay, findMoveForStep, parseMoveFrames, sf6MeterTotal } from './frameParse'
import type { GameId } from '../engine/types'

const root = join(dirname(fileURLToPath(import.meta.url)), '../../public/data')

function loadMove(game: GameId, character: string, pred: (m: MoveData) => boolean): MoveData {
  const file = JSON.parse(readFileSync(join(root, game, `${character}.json`), 'utf8')) as {
    moves: MoveData[]
  }
  const move = file.moves.find(pred)
  if (!move) throw new Error(`missing fixture ${game}/${character}`)
  return move
}

function stub(partial: Partial<MoveData> & Pick<MoveData, 'startup' | 'active' | 'recovery'>): MoveData {
  return {
    id: partial.id ?? 'stub',
    name: partial.name ?? 'Stub',
    notation: partial.notation ?? '5LP',
    category: partial.category ?? 'normal',
    startup: partial.startup,
    active: partial.active,
    recovery: partial.recovery,
    total: partial.total ?? null,
    onHit: partial.onHit ?? null,
    onBlock: partial.onBlock ?? null,
    damage: partial.damage ?? null,
    guard: partial.guard ?? null,
    cancel: partial.cancel ?? null,
    notes: partial.notes ?? null,
  }
}

describe('honest frame parser', () => {
  it('uses the SF6 off-by-1 startup convention so Active Frame 1 lands on frame S', () => {
    const parsed = parseMoveFrames(
      stub({ startup: '3', active: '2', recovery: '9', total: '13', onHit: '+4', onBlock: '-1' }),
      'sf6',
    )
    expect(parsed.startupListed).toBe(3)
    expect(parsed.startupCells).toBe(2)
    expect(parsed.firstActiveIndex).toBe(2)
    expect(parsed.firstActiveFrame).toBe(3)
    expect(parsed.cells[0]?.kind).toBe('startup')
    expect(parsed.cells[1]?.kind).toBe('startup')
    expect(parsed.cells[2]?.kind).toBe('active')
    expect(parsed.cells.filter((c) => c.kind === 'startup')).toHaveLength(2)
    expect(sf6MeterTotal(3, 2, 9)).toBe(13)
  })

  it('keeps the (S-1)+A+R total-frame invariant on listed SF6 and USF4 jabs', () => {
    const ryu2lp = loadMove('sf6', 'ryu', (m) => m.notation === '2LP')
    const sf6 = parseMoveFrames(ryu2lp, 'sf6')
    expect(ryu2lp.startup).toBe('4')
    expect(ryu2lp.active).toBe('2')
    expect(ryu2lp.recovery).toBe('9')
    expect(sf6.startupCells).toBe(3)
    expect(sf6.firstActiveIndex).toBe(3)
    expect(sf6.firstActiveFrame).toBe(4)
    expect(sf6.totalCells).toBe(3 + 2 + 9)
    expect(sf6.totalCells).toBe(Number(ryu2lp.total))

    const usf4lp = loadMove('usf4', 'ryu', (m) => m.name === 'Crouch LP')
    const usf4 = parseMoveFrames(usf4lp, 'usf4')
    expect(usf4lp.startup).toBe('3')
    expect(usf4.startupCells).toBe(2)
    expect(usf4.firstActiveFrame).toBe(3)
    expect(usf4.totalCells).toBe(sf6MeterTotal(3, 2, 7))
    expect(usf4.totalCells).toBe(Number(usf4lp.total))
  })

  it('parses multi-hit gaps, comma gaps, ranges, flash tags, and super-flash startup', () => {
    const multi = parseMoveFrames(stub({ startup: '16', active: '2(3)2', recovery: '14' }), 'sf6')
    const kinds = multi.cells.slice(multi.startupCells).map((c) => c.kind)
    expect(kinds.slice(0, 7)).toEqual(['active', 'active', 'gap', 'gap', 'gap', 'active', 'active'])

    const comma = parseMoveFrames(stub({ startup: '6', active: '2,2', recovery: '10' }), 'sf6')
    const commaBand = comma.cells.slice(comma.startupCells, comma.startupCells + 5)
    expect(commaBand.map((c) => c.kind)).toEqual(['active', 'active', 'gap', 'active', 'active'])
    expect(commaBand[2]?.hatched).toBe(true)
    expect(commaBand[2]?.label).toBe('?')

    const range = parseMoveFrames(stub({ startup: '4~6', active: '3', recovery: '10' }), 'strive')
    expect(range.startupListed).toBe(4)
    expect(range.startupCells).toBe(3)
    expect(range.cells.some((c) => c.kind === 'startup' && c.hatched)).toBe(true)

    const flash = parseMoveFrames(
      stub({ startup: '13+(84 Flash)+79', active: '3', recovery: '20' }),
      'strive',
    )
    expect(flash.flashTag).toMatch(/84 Flash/)
    expect(flash.startupListed).toBe(13)
    expect(flash.startupCells).toBe(12)

    const superFlash = parseMoveFrames(stub({ startup: '4+5', active: '3', recovery: '20' }), 'mbtl')
    expect(superFlash.startupListed).toBe(4)
    expect(superFlash.cells.some((c) => c.hatched && (c.label ?? '').includes('+5'))).toBe(true)

    const alt = parseMoveFrames(stub({ startup: '5(2)', active: '12', recovery: '32[40]' }), 'sf6')
    expect(alt.startupListed).toBe(5)
    expect(alt.altTags.some((t) => t.includes('2'))).toBe(true)
    expect(alt.altTags.some((t) => t.includes('40'))).toBe(true)
  })

  it('renders until-land / projectile bands and landing recovery tails without guessing counts', () => {
    const until = parseMoveFrames(
      stub({ startup: '21', active: 'Until Hit', recovery: 'Until Landing+10' }),
      'strive',
    )
    const unknownActive = until.cells.filter((c) => c.kind === 'unknown' || c.kind === 'projectile')
    expect(unknownActive).toHaveLength(3)
    expect(unknownActive.every((c) => c.hatched)).toBe(true)
    expect(unknownActive[0]?.label).toMatch(/Until Hit/i)
    expect(until.cells.some((c) => c.kind === 'landing' && c.hatched)).toBe(true)

    const proj = parseMoveFrames(stub({ startup: '15', active: 'P', recovery: 'Total 43' }), 'dbfz')
    expect(proj.cells.filter((c) => c.kind === 'projectile')).toHaveLength(3)
    expect(proj.recoveryCells).toBeNull()
    expect(proj.recoveryDerived).toBe(false)

    const land = parseMoveFrames(stub({ startup: '11', active: '2', recovery: '16 land' }), 'sf6')
    expect(land.cells.some((c) => c.kind === 'landing' && c.hatched)).toBe(true)
  })

  it('derives recovery from Total only when S and A are exact and R >= 0', () => {
    const asuka = loadMove('strive', 'asuka-r', (m) => m.name === 'Accipiter Metron')
    const parsed = parseMoveFrames(asuka, 'strive')
    expect(asuka.startup).toBe('19')
    expect(asuka.active).toBe('3')
    expect(asuka.recovery).toBe('Total 48')
    expect(parsed.recoveryDerived).toBe(true)
    expect(parsed.recoveryTooltip).toBe('derived from Total')
    expect(parsed.recoveryCells).toBe(48 - (19 - 1) - 3)

    const projectileTotal = parseMoveFrames(
      stub({ startup: '15', active: 'P', recovery: 'Total 43' }),
      'dbfz',
    )
    expect(projectileTotal.recoveryCells).toBeNull()
    expect(projectileTotal.recoveryDerived).toBe(false)
  })

  it('does not fabricate Tekken 8 active frames from iN or iN~M startup ranges', () => {
    const jab = loadMove('tekken8', 'jin', (m) => m.notation === '1')
    const jabParsed = parseMoveFrames(jab, 'tekken8')
    expect(jab.active).toBeNull()
    expect(jab.startup).toBe('i10')
    expect(jabParsed.startupListed).toBe(10)
    expect(jabParsed.startupCells).toBe(9)
    expect(jabParsed.activeCells).toBeNull()
    expect(jabParsed.unknownActive).toBe(true)
    expect(jabParsed.cells.filter((c) => c.kind === 'active')).toHaveLength(0)
    const jabUnknown = jabParsed.cells.filter((c) => c.kind === 'unknown' && c.hatched)
    expect(jabUnknown.length).toBeGreaterThan(0)
    expect(jabUnknown.every((c) => c.label === '?')).toBe(true)
    expect(jabUnknown[0]?.tooltip).toMatch(/Active frames not listed in wiki/i)

    const electric = loadMove('tekken8', 'jin', (m) => m.startup === 'i16~17' && m.active == null)
    const electricParsed = parseMoveFrames(electric, 'tekken8')
    expect(electricParsed.startupListed).toBe(16)
    expect(electricParsed.activeCells).toBeNull()
    expect(electricParsed.unknownActive).toBe(true)
    expect(electricParsed.cells.filter((c) => c.kind === 'active')).toHaveLength(0)
    expect(electricParsed.cells.some((c) => c.kind === 'unknown' && c.hatched && c.label === '?')).toBe(true)
    expect(electricParsed.cells.some((c) => c.kind === 'startup' && c.hatched)).toBe(false)

    const ranged = loadMove('tekken8', 'shaheen', (m) => m.startup === 'i18~20' && m.active == null)
    const rangedParsed = parseMoveFrames(ranged, 'tekken8')
    expect(rangedParsed.startupListed).toBe(18)
    expect(rangedParsed.activeCells).toBeNull()
    expect(rangedParsed.unknownActive).toBe(true)

    const missing = parseMoveFrames(stub({ startup: null, active: null, recovery: 'r19' }), 'tekken8')
    expect(missing.unknownActive).toBe(true)
    expect(missing.cells.some((c) => c.kind === 'unknown' && c.hatched && c.label === '?')).toBe(true)
  })

  it('shows ? in the ACTIVE header when Tekken 8 wiki data omits active frames', () => {
    const jab = loadMove('tekken8', 'law', (m) => m.notation === '1')
    const jabParsed = parseMoveFrames(jab, 'tekken8')
    expect(jab.name).toBe('Jab')
    expect(jab.active).toBeNull()
    expect(jab.startup).toBe('i10')
    expect(jabParsed.activeCells).toBeNull()
    expect(jabParsed.unknownActive).toBe(true)
    const jabHeader = activeHeaderDisplay(jab, jabParsed)
    expect(jabHeader.label).toBe('?')
    expect(jabHeader.tooltip).toMatch(/Active frames not listed in wiki/i)

    const electric = loadMove('tekken8', 'jin', (m) => m.startup === 'i16~17' && m.active == null)
    const electricParsed = parseMoveFrames(electric, 'tekken8')
    const electricHeader = activeHeaderDisplay(electric, electricParsed)
    expect(electricParsed.activeCells).toBeNull()
    expect(electricHeader.label).toBe('?')
    expect(electricHeader.tooltip).toMatch(/Active frames not listed in wiki/i)

    const listed = loadMove('sf6', 'ryu', (m) => m.notation === '2LP')
    const listedParsed = parseMoveFrames(listed, 'sf6')
    const listedHeader = activeHeaderDisplay(listed, listedParsed)
    expect(listedHeader.label).toBe(listed.active)
    expect(listedHeader.tooltip).toBeNull()
  })

  it('derives BBCF/DBFZ grounded onHit from Attack Level and keeps MBTL / unlisted levels as —', () => {
    const bbcf = parseMoveFrames(
      stub({
        startup: '7',
        active: '2',
        recovery: '10',
        onHit: null,
        onBlock: '-3',
        notes: 'Attack Level Lv 2',
      }),
      'bbcf',
    )
    expect(bbcf.onHitLabel).toBe('-2')
    expect(bbcf.onHitDerived).toBe(true)
    expect(bbcf.onHitRaw).toBeNull()
    expect(bbcf.onHitTooltip).toMatch(/Attack Level/)
    expect(bbcf.onHitTooltip).toMatch(/On Block/)
    expect(bbcf.onHitTooltip).toMatch(/wiki On Hit/i)

    const dbfz = parseMoveFrames(
      stub({
        startup: '6',
        active: '3',
        recovery: '13',
        onHit: null,
        onBlock: '-4',
        notes: 'Attack Level Lv 0',
      }),
      'dbfz',
    )
    expect(dbfz.onHitLabel).toBe('-1')
    expect(dbfz.onHitDerived).toBe(true)
    expect(dbfz.onHitRaw).toBeNull()
    expect(dbfz.onHitTooltip).toMatch(/Attack Level/)
    expect(dbfz.onHitTooltip).toMatch(/On Block/)
    expect(dbfz.onHitTooltip).toMatch(/wiki On Hit/i)

    const dbfzLv4 = parseMoveFrames(
      stub({ startup: '12', active: '4', recovery: '17', onHit: null, onBlock: '-5', notes: 'Attack Level Lv 4' }),
      'dbfz',
    )
    expect(dbfzLv4.onHitLabel).toBe('+2')

    for (const [game, character, notation] of [
      ['bbcf', 'ragna-the-bloodedge', '2A'],
      ['mbtl', 'shiki-tohno', '5A'],
      ['dbfz', 'goku', '5L'],
    ] as const) {
      const move = loadMove(game, character, (m) => m.notation === notation)
      const parsed = parseMoveFrames(move, game)
      expect(move.onHit).toBeNull()
      expect(parsed.onHitLabel).toBe('—')
      expect(parsed.onHitDerived).toBe(false)
      expect(parsed.onHitRaw).toBeNull()
    }

    const listed = parseMoveFrames(
      stub({ startup: '4', active: '2', recovery: '9', onHit: '+4', onBlock: '-1' }),
      'sf6',
    )
    expect(listed.onHitDerived).toBe(false)
    expect(listed.onHitRaw).toBe('+4')
    expect(listed.onHitLabel).toBe('+4')

    const chargeLevelName = parseMoveFrames(
      stub({
        name: '2D Lv1',
        startup: '13',
        active: '7',
        recovery: '29',
        onHit: null,
        onBlock: '-12',
        notes: 'Hold button for more hits',
      }),
      'bbcf',
    )
    expect(chargeLevelName.onHitDerived).toBe(false)
    expect(chargeLevelName.onHitLabel).toBe('—')
  })

  it('keeps cancel tags separate from the trainer input window', () => {
    const ryu = loadMove('sf6', 'ryu', (m) => m.notation === '2LP')
    const parsed = parseMoveFrames(ryu, 'sf6')
    expect(parsed.cancelTags.join(' ')).toMatch(/Sp/)
    expect(parsed.cancelTags.join(' ')).toMatch(/SA/)
    expect(parsed.cancelLabel).toMatch(/Cancelable/)
  })

  it('parses a golden listed move from every supported game without inventing missing numbers', () => {
    const fixtures: { game: GameId; character: string; notation: string }[] = [
      { game: 'sf6', character: 'ryu', notation: '2LP' },
      { game: 'tekken8', character: 'jin', notation: '1' },
      { game: 'strive', character: 'ky', notation: '5P' },
      { game: 'cotw', character: 'terry', notation: '2A' },
      { game: '2xko', character: 'ahri', notation: '5L' },
      { game: 'bbcf', character: 'ragna-the-bloodedge', notation: '5A' },
      { game: 'mbtl', character: 'shiki-tohno', notation: '5A' },
      { game: 'dbfz', character: 'goku', notation: '5L' },
      { game: 'umvc3', character: 'ryu', notation: '5L' },
      { game: 'usf4', character: 'ryu', notation: 'Crouch LP' },
      { game: 'mk1', character: 'ashrah', notation: '1' },
      { game: 'tokon', character: 'black-panther', notation: '5L' },
    ]
    for (const fixture of fixtures) {
      const move = loadMove(fixture.game, fixture.character, (m) => m.notation === fixture.notation)
      const parsed = parseMoveFrames(move, fixture.game)
      expect(parsed.cells.length).toBeGreaterThan(0)
      if (move.onHit == null && !parsed.onHitDerived) expect(parsed.onHitLabel).toBe('—')
      if (move.active == null) expect(parsed.unknownActive).toBe(true)
      const listedStartup = parsed.startupListed
      if (listedStartup !== null) {
        expect(parsed.startupCells).toBe(Math.max(0, listedStartup - 1))
        expect(parsed.firstActiveFrame).toBe(listedStartup)
      }
    }
  })

  it('matches trainer step notation like ↓ + MK / cr.MK to the listed 2MK row', () => {
    const file = JSON.parse(readFileSync(join(root, 'sf6', 'chun-li.json'), 'utf8')) as { moves: MoveData[] }
    const matched = findMoveForStep(file.moves, '↓ + MK', 'cr.MK')
    expect(matched?.notation).toBe('2MK')
    expect(matched?.startup).toBeTruthy()
    const parsed = parseMoveFrames(matched, 'sf6')
    expect(parsed.unknownActive).toBe(false)
    expect(parsed.startupCells).toBeGreaterThan(0)
  })
})

describe('defender preview', () => {
  const move = stub({ startup: '7', active: '3', recovery: '19', onHit: '-2', onBlock: '-6' })
  it('changes the duration as well as the pattern on block', () => {
    const hit = parseMoveFrames(move, 'sf6', 'hit')
    const block = parseMoveFrames(move, 'sf6', 'block')
    expect(hit.stunCells.filter(c => c.kind === 'stun-hit')).toHaveLength(19)
    expect(block.stunCells.filter(c => c.kind === 'stun-block')).toHaveLength(15)
    expect(block.cells).toEqual(hit.cells)
  })
  it('does not borrow a missing block value from hit', () => {
    expect(parseMoveFrames({ ...move, onBlock: null }, 'sf6', 'block').stunCells).toEqual([])
  })
})
