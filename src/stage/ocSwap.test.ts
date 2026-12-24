import { describe, expect, it } from 'vitest'
import { OC_ATLAS, OC_PARTS } from './ocRig'
import { selectOcSwaps } from './ocSwap'

describe('OC swap-part selection and atlas mapping', () => {
  it('exposes atlas frames that match each swap-part sprite size', () => {
    for (const id of [
      'palm_strike_forearm',
      'grab_forearm',
      'uppercut_forearm',
      'back_guard_arm',
      'extended_kick_shin',
      'heel_axe_kick_shin',
      'head_shout',
      'head_hitstun',
    ] as const) {
      const frame = OC_ATLAS?.frames[id]
      const part = OC_PARTS[id]
      expect(frame?.w).toBe(part.width)
      expect(frame?.h).toBe(part.height)
    }
    expect(OC_PARTS.back_guard_arm.zIndex).toBe(22)
    expect(OC_PARTS.extended_kick_shin.pivot).toEqual([0.78, 0.14])
    expect(OC_PARTS.heel_axe_kick_shin.pivot).toEqual([0.68, 0.14])
  })

  it('selects idle guard arm and shout/hitstun heads from pose context', () => {
    expect(selectOcSwaps({ poseId: 'idle', phase: 'idle' }).backArm).toBe('back_guard_arm')
    expect(selectOcSwaps({ poseId: 'stand_heavy', archetypeId: 'stand_heavy', phase: 'active' }).head).toBe(
      'head_shout',
    )
    expect(selectOcSwaps({ poseId: 'blockstun', phase: 'active', hitFlash: 'block' }).head).toBe('head_hitstun')
  })
})
