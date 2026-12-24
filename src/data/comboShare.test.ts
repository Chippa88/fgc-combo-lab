import { describe, expect, it } from 'vitest'
import { decodeComboShare, encodeComboShare, parseComboNotation } from './comboShare'
import { getGame } from './games'

describe('custom combo notation and share links', () => {
  it('parses numpad routes split on > into trainer steps', () => {
    const steps = parseComboNotation(getGame('sf6'), '2MK > DR > 5HP > 236MK')
    expect(steps.map((s) => s.notation)).toEqual(['2MK', 'DR', '5HP', '236MK'])
    expect(steps[0].stance).toBe('crouch')
    expect(steps[1].dash).toBe(true)
    expect(steps[3].motion).toBe('qcf')
  })

  it('round-trips a shareable combo payload', () => {
    const encoded = encodeComboShare({
      gameId: 'sf6',
      characterId: 'ryu',
      name: 'Meter dump',
      notation: '2MK > DR > 5HP > 236MK',
    })
    expect(encoded.length).toBeGreaterThan(8)
    expect(decodeComboShare(encoded)).toEqual({
      gameId: 'sf6',
      characterId: 'ryu',
      name: 'Meter dump',
      notation: '2MK > DR > 5HP > 236MK',
    })
  })
})
