import { describe, expect, it } from 'vitest'
import { getGame } from './games'
import { parseMoveStep } from './notation'

describe('notation parser audit cases', () => {
  it('maps USF4 named Hadoken and Shoryuken instead of falling back to LP', () => {
    const game = getGame('usf4')
    const hadoken = parseMoveStep(game, 'Hadoken', 'Hadoken')
    expect(hadoken.motion).toBe('qcf')
    expect(hadoken.anyButtons).toEqual(['LP', 'MP', 'HP'])
    expect(hadoken.buttons).not.toEqual(['LP'])
    const dp = parseMoveStep(game, 'Shoryuken LP', 'Shoryuken')
    expect(dp.motion).toBe('dp')
    expect(dp.buttons).toEqual(['LP'])
  })

  it('treats MK1 BF as a back-forward motion, not an 8-frame charge', () => {
    const game = getGame('mk1')
    const bf = parseMoveStep(game, 'bf1', 'Spear')
    expect(bf.motion).toBe('bf')
    expect(bf.chargeFrames).toBeUndefined()
    expect(bf.buttons).toEqual(['1'])
    const bk = parseMoveStep(game, 'B+K', 'Throw tech')
    expect(bk.dirNeed).toBe('back')
    expect(bk.anyButtons).toEqual(['3', '4'])
    const fk = parseMoveStep(game, 'F+K', 'Forward kick')
    expect(fk.dirNeed).toBe('forward')
  })

  it('does not force crouch on CotW 236 motions', () => {
    const step = parseMoveStep(getGame('cotw'), '236A', 'Power Wave')
    expect(step.motion).toBe('qcf')
    expect(step.stance).not.toBe('crouch')
    expect(step.dirNeed).not.toBe('down')
  })

  it('accepts any SF6 punch or kick for generic P/K', () => {
    const game = getGame('sf6')
    const punch = parseMoveStep(game, '236236P', 'Super')
    expect(punch.anyButtons).toEqual(['LP', 'MP', 'HP'])
    const kick = parseMoveStep(game, '236236K', 'Super kick')
    expect(kick.anyButtons).toEqual(['LK', 'MK', 'HK'])
  })

  it('accepts any UMvC3 attack for 236X', () => {
    const step = parseMoveStep(getGame('umvc3'), '236X', 'Special')
    expect(step.motion).toBe('qcf')
    expect(step.anyButtons).toEqual(['L', 'M', 'H', 'S'])
    expect(step.buttons).not.toEqual(['L'])
  })
})
