import { describe, expect, it } from 'vitest'
import type { MoveData } from './frameData'
import { classifyPose, defenderPose, facingSign, poseIdFromArchetype, POSE_IDS } from './movePose'
import { MARTIAL_ARCHETYPE_IDS } from '../stage/moveVisualMapper'
import type { GameId } from '../engine/types'

function move(partial: Partial<MoveData> & Pick<MoveData, 'name' | 'notation'>): MoveData {
  return {
    id: partial.id ?? partial.notation,
    name: partial.name,
    notation: partial.notation,
    category: partial.category ?? 'normal',
    startup: partial.startup ?? '5',
    active: partial.active ?? '3',
    recovery: partial.recovery ?? '10',
    total: partial.total ?? null,
    onHit: partial.onHit ?? null,
    onBlock: partial.onBlock ?? null,
    damage: partial.damage ?? null,
    guard: partial.guard ?? 'Mid',
    cancel: partial.cancel ?? null,
    notes: partial.notes ?? null,
  }
}

const GOLDEN: { game: GameId; move: MoveData; pose: ReturnType<typeof classifyPose> }[] = [
  { game: 'sf6', move: move({ name: 'Standing Light Punch', notation: '5LP', guard: 'Mid' }), pose: 'stand_light' },
  { game: 'sf6', move: move({ name: 'Low Spinning Sweep', notation: '2HK', guard: 'Low' }), pose: 'crouch_low_sweep' },
  { game: 'sf6', move: move({ name: 'Hadoken', notation: '236LP', category: 'special', notes: '1-hit projectile' }), pose: 'fireball_proj' },

  { game: 'tekken8', move: move({ name: 'Jab', notation: '1', guard: 'High' }), pose: 'stand_light' },
  { game: 'tekken8', move: move({ name: 'Electric Thrusting Uppercut', notation: 'CD.df+2', notes: 'EWGF' }), pose: 'dp_rising_aa' },
  { game: 'tekken8', move: move({ name: 'Double Face Kick', notation: '1+3', category: 'throw', guard: 'Throw' }), pose: 'command_grab_throw' },

  { game: 'strive', move: move({ name: '5P', notation: '5P' }), pose: 'stand_light' },
  { game: 'strive', move: move({ name: '2D', notation: '2D', guard: 'Low' }), pose: 'crouch_low_sweep' },
  { game: 'strive', move: move({ name: 'j.D', notation: 'j.D' }), pose: 'jump_air' },

  { game: 'cotw', move: move({ name: 'crouch A', notation: '2A', guard: 'Mid' }), pose: 'crouch_light' },
  { game: 'cotw', move: move({ name: 'Power Wave', notation: '236A', category: 'special', active: 'Projectile' }), pose: 'fireball_proj' },
  { game: 'cotw', move: move({ name: 'Back Throw', notation: '4AB', category: 'throw' }), pose: 'command_grab_throw' },

  { game: '2xko', move: move({ name: '5L', notation: '5L' }), pose: 'stand_light' },
  { game: '2xko', move: move({ name: '2L', notation: '2L', guard: 'Low' }), pose: 'crouch_low_sweep' },
  { game: '2xko', move: move({ name: 'j.L', notation: 'j.L' }), pose: 'jump_air' },

  { game: 'bbcf', move: move({ name: '5A', notation: '5A' }), pose: 'stand_light' },
  { game: 'bbcf', move: move({ name: '5C', notation: '5C' }), pose: 'stand_heavy' },
  { game: 'bbcf', move: move({ name: 'j.A', notation: 'j.A' }), pose: 'jump_air' },

  { game: 'mbtl', move: move({ name: '5A', notation: '5A', guard: 'Low' }), pose: 'stand_light' },
  { game: 'mbtl', move: move({ name: '5C', notation: '5C' }), pose: 'stand_heavy' },
  { game: 'mbtl', move: move({ name: '623A', notation: '623A', category: 'special' }), pose: 'dp_rising_aa' },

  { game: 'dbfz', move: move({ name: '5L', notation: '5L' }), pose: 'stand_light' },
  { game: 'dbfz', move: move({ name: '5H', notation: '5H' }), pose: 'stand_heavy' },
  { game: 'dbfz', move: move({ name: '6M', notation: '6M', guard: 'High', category: 'unique' }), pose: 'overhead' },

  { game: 'umvc3', move: move({ name: 'Standing Light', notation: '5L' }), pose: 'stand_light' },
  { game: 'umvc3', move: move({ name: 'Crouching Light', notation: '2L', guard: 'Low' }), pose: 'crouch_low_sweep' },
  { game: 'umvc3', move: move({ name: 'Collarbone Breaker', notation: '6M', guard: 'OH', category: 'unique' }), pose: 'overhead' },

  { game: 'usf4', move: move({ name: 'Close LP', notation: 'Close LP' }), pose: 'stand_light' },
  { game: 'usf4', move: move({ name: 'Crouch LP', notation: 'Crouch LP' }), pose: 'crouch_light' },
  { game: 'usf4', move: move({ name: 'Hadoken', notation: 'Hadoken', notes: 'Projectile Speed: 0.055' }), pose: 'fireball_proj' },

  { game: 'mk1', move: move({ name: "Heaven's Palm", notation: '1', guard: 'High' }), pose: 'stand_light' },
  { game: 'mk1', move: move({ name: 'Harmful Hack', notation: 'D1', guard: 'Mid' }), pose: 'crouch_light' },
  { game: 'mk1', move: move({ name: 'Helping Hand', notation: 'J1' }), pose: 'jump_air' },

  { game: 'tokon', move: move({ name: '5L', notation: '5L' }), pose: 'stand_light' },
  { game: 'tokon', move: move({ name: '2H', notation: '2H', guard: 'Mid' }), pose: 'crouch_heavy' },
  { game: 'tokon', move: move({ name: 'EX Wild Hunt', notation: '623H', category: 'special' }), pose: 'dp_rising_aa' },
]

describe('18-pose classifier', () => {
  it('exposes the 18 training-stage poses', () => {
    expect(POSE_IDS).toHaveLength(18)
  })

  it('classifies three listed moves per game with first-match priority', () => {
    expect(GOLDEN).toHaveLength(36)
    for (const row of GOLDEN) {
      expect(classifyPose(row.move, row.game), `${row.game} ${row.move.notation}`).toBe(row.pose)
    }
  })

  it('maps supers, air steps, rush, and defender outcomes without inventing attacker state', () => {
    expect(
      classifyPose(move({ name: 'Shin Hashogeki', notation: '214214P', category: 'super' }), 'sf6'),
    ).toBe('super_flash')
    expect(
      classifyPose(move({ name: 'Drive Rush Cancel', notation: '66', category: 'normal' }), 'sf6'),
    ).toBe('rush_dash_special')
    expect(defenderPose('block')).toBe('blockstun')
    expect(defenderPose('kd')).toBe('knockdown')
    expect(defenderPose('hit')).toBe('hitstun')
  })

  it('mirrors facing around the feet for P1 and P2', () => {
    expect(facingSign('p1')).toBe(1)
    expect(facingSign('p2')).toBe(-1)
  })

  it('drives a stage pose from every martial archetype', () => {
    expect(MARTIAL_ARCHETYPE_IDS).toHaveLength(32)
    for (const archetypeId of MARTIAL_ARCHETYPE_IDS) {
      expect(POSE_IDS).toContain(poseIdFromArchetype(archetypeId))
    }
    expect(poseIdFromArchetype('rising_dp')).toBe('dp_rising_aa')
    expect(poseIdFromArchetype('fireball_projectile')).toBe('fireball_proj')
    expect(poseIdFromArchetype('crouch_sweep')).toBe('crouch_low_sweep')
  })
})
