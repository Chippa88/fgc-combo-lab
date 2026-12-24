import { describe, expect, it } from 'vitest'
import { getGame } from '../data/games'
import { parseMoveStep } from '../data/notation'
import {
  mirrorDirNeed,
  mirrorMotion,
  mirrorNotation,
  mirrorNumpad,
  mirrorStep,
  mirrorTrial,
} from './sides'
import type { TrialDef } from './types'

describe('P1 / P2 direction mirroring', () => {
  it('mirrors horizontal numpad directions and leaves verticals alone', () => {
    expect(mirrorNumpad(4)).toBe(6)
    expect(mirrorNumpad(6)).toBe(4)
    expect(mirrorNumpad(1)).toBe(3)
    expect(mirrorNumpad(3)).toBe(1)
    expect(mirrorNumpad(7)).toBe(9)
    expect(mirrorNumpad(9)).toBe(7)
    expect(mirrorNumpad(2)).toBe(2)
    expect(mirrorNumpad(5)).toBe(5)
    expect(mirrorNumpad(8)).toBe(8)
  })

  it('mirrors 236 ↔ 214 and 623 ↔ 421 in notation strings', () => {
    expect(mirrorNotation('236MK')).toBe('214MK')
    expect(mirrorNotation('214HP')).toBe('236HP')
    expect(mirrorNotation('623LP')).toBe('421LP')
    expect(mirrorNotation('421MK')).toBe('623MK')
    expect(mirrorNotation('2MK')).toBe('2MK')
    expect(mirrorNotation('5HP')).toBe('5HP')
    expect(mirrorNotation('6HP')).toBe('4HP')
    expect(mirrorNotation('4MK')).toBe('6MK')
    expect(mirrorNotation('236236P')).toBe('214214P')
  })

  it('mirrors motion ids and dir needs for P2', () => {
    expect(mirrorMotion('qcf')).toBe('qcb')
    expect(mirrorMotion('qcb')).toBe('qcf')
    expect(mirrorMotion('dp')).toBe('rdp')
    expect(mirrorMotion('rdp')).toBe('dp')
    expect(mirrorMotion('hcf')).toBe('hcb')
    expect(mirrorMotion('hcb')).toBe('hcf')
    expect(mirrorMotion('chargeBack')).toBe('chargeBack')
    expect(mirrorDirNeed('forward')).toBe('back')
    expect(mirrorDirNeed('back')).toBe('forward')
    expect(mirrorDirNeed('df')).toBe('db')
    expect(mirrorDirNeed('db')).toBe('df')
    expect(mirrorDirNeed('down')).toBe('down')
  })

  it('mirrors a parsed special so P2 evaluates the opposite motion', () => {
    const game = getGame('sf6')
    const p1 = parseMoveStep(game, '236MK', 'Hadoken')
    const p2 = mirrorStep(p1)
    expect(p1.motion).toBe('qcf')
    expect(p2.motion).toBe('qcb')
    expect(p2.notation).toBe('214MK')
  })

  it('leaves P1 trials unchanged and mirrors every step for P2', () => {
    const trial: TrialDef = {
      id: 't',
      name: 'BnB',
      difficulty: 'BnB',
      summary: 'test',
      steps: [
        parseMoveStep(getGame('sf6'), '2MK', 'cr.MK'),
        parseMoveStep(getGame('sf6'), '236MK', 'Hadoken'),
      ],
    }
    expect(mirrorTrial(trial, 'p1').steps[1].notation).toBe('236MK')
    expect(mirrorTrial(trial, 'p2').steps[1].notation).toBe('214MK')
    expect(mirrorTrial(trial, 'p2').steps[1].motion).toBe('qcb')
  })
})
