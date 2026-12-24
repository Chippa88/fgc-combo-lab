import { describe, expect, it } from 'vitest'
import {
  FIGHTER_JOINT_IDS,
  attackPhase,
  sampleFighterPose,
  strikingReach,
} from './fighterRig'

describe('12-joint fighter phase interpolation', () => {
  it('exposes the articulated martial-artist skeleton used by the training stage', () => {
    expect(FIGHTER_JOINT_IDS).toEqual([
      'hip',
      'chest',
      'head',
      'lShoulder',
      'lElbow',
      'lHand',
      'rShoulder',
      'rElbow',
      'rHand',
      'lKnee',
      'lFoot',
      'rKnee',
      'rFoot',
    ])
  })

  it('maps meter playhead onto startup, active, and recovery using listed frame counts', () => {
    expect(attackPhase(null, 7, 3, 12).phase).toBe('idle')
    expect(attackPhase(0, 7, 3, 12).phase).toBe('startup')
    expect(attackPhase(5, 7, 3, 12).phase).toBe('startup')
    expect(attackPhase(6, 7, 3, 12).phase).toBe('active')
    expect(attackPhase(8, 7, 3, 12).phase).toBe('active')
    expect(attackPhase(9, 7, 3, 12).phase).toBe('recovery')
    expect(attackPhase(20, 7, 3, 12).phase).toBe('recovery')
    expect(attackPhase(22, 7, 3, 12).phase).toBe('idle')
  })

  it('winds up in startup, snaps reach on active, and settles through recovery', () => {
    const idle = sampleFighterPose('stand_medium', { phase: 'idle', t: 0, bob: 0 })
    const windup = sampleFighterPose('stand_medium', { phase: 'startup', t: 1, bob: 0 })
    const active = sampleFighterPose('stand_medium', { phase: 'active', t: 0.5, bob: 0 })
    const recover = sampleFighterPose('stand_medium', { phase: 'recovery', t: 1, bob: 0 })

    expect(strikingReach(windup)).toBeLessThan(strikingReach(idle) + 4)
    expect(strikingReach(active)).toBeGreaterThan(strikingReach(windup) + 10)
    expect(strikingReach(recover)).toBeLessThan(strikingReach(active) - 6)
    expect(Math.abs(strikingReach(recover) - strikingReach(idle))).toBeLessThan(6)
  })

  it('bobs the idle head without changing the rest pose reach', () => {
    const rest = sampleFighterPose('idle', { phase: 'idle', t: 0, bob: 0 })
    const breath = sampleFighterPose('idle', { phase: 'idle', t: 0, bob: 1 })
    expect(breath.head.y).toBeLessThan(rest.head.y)
    expect(strikingReach(breath)).toBeCloseTo(strikingReach(rest), 5)
  })
})
