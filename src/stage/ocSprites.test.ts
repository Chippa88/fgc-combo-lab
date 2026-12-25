import { describe, expect, it } from 'vitest'
import { MARTIAL_ARCHETYPE_IDS, SUPER_FINISHER_IDS } from './moveVisualMapper'
import { POSE_IDS } from '../data/movePose'
import {
  FLOOR_Y_RATIO,
  OC_SPRITE_FILES,
  OC_SPRITE_IDS,
  selectOcSprite,
  spriteForArchetype,
  spriteForPose,
  spriteJuice,
  stageFloorY,
} from './ocSprites'

describe('full-body OC sprite mapping', () => {
  it('ships 24 named full-body poses and maps every pose id plus 32 archetypes', () => {
    expect(OC_SPRITE_IDS).toHaveLength(24)
    expect(Object.keys(OC_SPRITE_FILES)).toHaveLength(24)
    for (const pose of POSE_IDS) {
      expect(OC_SPRITE_IDS).toContain(spriteForPose(pose))
    }
    expect(MARTIAL_ARCHETYPE_IDS).toHaveLength(32)
    for (const archetype of MARTIAL_ARCHETYPE_IDS) {
      expect(OC_SPRITE_IDS).toContain(spriteForArchetype(archetype))
    }
    for (const finisher of SUPER_FINISHER_IDS) {
      expect(OC_SPRITE_IDS).toContain(
        selectOcSprite({ poseId: 'super_flash', superFinisher: finisher }),
      )
    }
  })

  it('selects idle, crouch, dash, block, and hitstun from live stage state', () => {
    expect(selectOcSprite({ poseId: 'idle' })).toBe('idle_stance')
    expect(selectOcSprite({ poseId: 'idle', crouching: true })).toBe('crouch')
    expect(selectOcSprite({ poseId: 'idle', walkingForward: true })).toBe('walk_forward')
    expect(selectOcSprite({ poseId: 'idle', walkingBack: true })).toBe('dash_back')
    expect(selectOcSprite({ poseId: 'stand_medium', blocking: true })).toBe('block')
    expect(selectOcSprite({ poseId: 'stand_heavy', hitstun: true })).toBe('hitstun')
    expect(selectOcSprite({ poseId: 'dp_rising_aa', archetypeId: 'rising_dp' })).toBe('uppercut')
    expect(selectOcSprite({ poseId: 'crouch_low_sweep', archetypeId: 'crouch_sweep' })).toBe('sweep')
  })

  it('adds idle breath, dash offset, airborne lift, and hitstop shake', () => {
    const idle = spriteJuice({
      sprite: 'idle_stance',
      frame: 14,
      phase: 'idle',
      facing: 1,
      hitstop: false,
    })
    expect(idle.breath).toBeGreaterThan(1)
    const dash = spriteJuice({
      sprite: 'dash_forward',
      frame: 0,
      phase: 'active',
      facing: 1,
      hitstop: false,
    })
    expect(dash.offsetX).toBeGreaterThan(8)
    const jump = spriteJuice({
      sprite: 'jump',
      frame: 0,
      phase: 'active',
      facing: 1,
      hitstop: false,
    })
    expect(jump.airborne).toBe(true)
    expect(jump.lift).toBeGreaterThan(20)
    const frozen = spriteJuice({
      sprite: 'stand_jab',
      frame: 3,
      phase: 'active',
      facing: 1,
      hitstop: true,
    })
    expect(Math.abs(frozen.shakeX)).toBeGreaterThan(0)
  })

  it('keeps FLOOR_Y at 0.82 of canvas height unless a bottom HUD reserve is required', () => {
    expect(FLOOR_Y_RATIO).toBe(0.82)
    expect(stageFloorY(1000)).toBeCloseTo(820)
    expect(stageFloorY(400, 120)).toBe(280)
  })
})
