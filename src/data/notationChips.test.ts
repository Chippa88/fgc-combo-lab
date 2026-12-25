import { describe, expect, it } from 'vitest'
import { getGame } from './games'
import { parseNotationChips } from './notationChips'

describe('FGC notation chips', () => {
  it('turns a quarter-circle fireball into direction arrows and a color-coded button', () => {
    const chips = parseNotationChips(getGame('sf6'), '↓↘→ + MK')
    expect(chips.map((c) => c.kind)).toEqual(['dir', 'dir', 'dir', 'btn'])
    expect(chips.filter((c) => c.kind === 'dir').map((c) => c.dir)).toEqual([2, 3, 6])
    expect(chips.at(-1)).toMatchObject({ kind: 'btn', id: 'MK', short: 'MK' })
  })

  it('keeps charge duration separate from forward inputs', () => {
    const chips = parseNotationChips(getGame('sf6'), '[← 50f] → + P')
    expect(chips[1]).toEqual({ kind: 'text', token: '50f' })
    expect(chips.filter(c => c.kind === 'dir').map(c => c.dir)).toEqual([4, 6])
  })

  it('keeps Tekken attack digits as buttons rather than directions', () => {
    const chips = parseNotationChips(getGame('tekken8'), '↓ + 2')
    expect(chips).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'dir', dir: 2 }),
        expect.objectContaining({ kind: 'btn', id: '2' }),
      ]),
    )
  })

  it('parses compact numpad routes used by the custom builder', () => {
    const chips = parseNotationChips(getGame('sf6'), '2MK')
    expect(chips[0]).toMatchObject({ kind: 'dir', dir: 2 })
    expect(chips[1]).toMatchObject({ kind: 'btn', id: 'MK' })
  })
})
