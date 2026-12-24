import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { MoveData } from '../data/frameData'
import { GAME_IDS, type GameId } from '../engine/types'
import {
  MARTIAL_ARCHETYPE_IDS,
  SUPER_FINISHER_IDS,
  VISUAL_PROFILES,
  getMoveVisualSpec,
  getVisualProfile,
} from './moveVisualMapper'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

function loadMoves(game: GameId, characterId: string): MoveData[] {
  const raw = JSON.parse(readFileSync(resolve(ROOT, `public/data/${game}/${characterId}.json`), 'utf8')) as {
    moves: MoveData[]
  }
  return raw.moves
}

function findMove(game: GameId, characterId: string, pred: (move: MoveData) => boolean): MoveData {
  const move = loadMoves(game, characterId).find(pred)
  if (!move) throw new Error(`No matching move in ${game}/${characterId}`)
  return move
}

function snapshot(move: MoveData): string {
  return JSON.stringify({
    category: move.category,
    notation: move.notation,
    guard: move.guard,
    startup: move.startup,
    active: move.active,
    recovery: move.recovery,
    onHit: move.onHit,
    onBlock: move.onBlock,
    notes: move.notes,
  })
}

describe('universal move visual mapper', () => {
  it('defines a visualProfile for every supported game', () => {
    expect(GAME_IDS).toHaveLength(12)
    for (const gameId of GAME_IDS) {
      const profile = getVisualProfile(gameId)
      expect(profile.gameId).toBe(gameId)
      expect(VISUAL_PROFILES[gameId]).toEqual(profile)
      expect(profile.stance).toBeTruthy()
      expect(profile.cadence).toBeTruthy()
      expect(profile.outlineMode).toBeTruthy()
      expect(profile.vfxPack).toBeTruthy()
      expect(profile.hitstopMultiplier).toBeGreaterThan(0)
      expect(profile.justFrameEffect).toBeTruthy()
      expect(profile.stageTheme).toBeTruthy()
      expect(profile.superMotif).toBeTruthy()
    }
    expect(getVisualProfile('sf6').stance).toBe('capcom_footsies')
    expect(getVisualProfile('tekken8').stance).toBe('tekken_3d')
    expect(getVisualProfile('strive').stance).toBe('anime_airdash')
    expect(getVisualProfile('2xko').stance).toBe('tag_chaos')
    expect(getVisualProfile('mk1').stance).toBe('mk_martial')
    expect(getVisualProfile('sf6').vfxPack).toBe('sf6_paint')
    expect(getVisualProfile('tekken8').justFrameEffect).toBe('electric_blue_spark')
    expect(getVisualProfile('sf6').justFrameEffect).toBe('rose_burst_gold')
  })

  it('exposes 32 martial archetypes and 5 super finishers', () => {
    expect(MARTIAL_ARCHETYPE_IDS).toHaveLength(32)
    expect(new Set(MARTIAL_ARCHETYPE_IDS).size).toBe(32)
    expect(SUPER_FINISHER_IDS).toEqual([
      'super_rush_flurry',
      'super_beam_pillar',
      'super_cinematic_strike',
      'super_rising_launcher',
      'super_trap_aoe',
    ])
  })

  it('maps real wiki moves from all 12 games without mutating frame data', () => {
    const samples: Array<{
      game: GameId
      characterId: string
      pick: (move: MoveData) => boolean
      archetypeId?: string
      superFinisherArchetype?: string
      hitzone: 'high' | 'mid' | 'low' | 'throw'
    }> = [
      {
        game: 'sf6',
        characterId: 'ryu',
        pick: (m) => m.notation === '5LP',
        archetypeId: 'stand_light',
        hitzone: 'mid',
      },
      {
        game: 'sf6',
        characterId: 'ryu',
        pick: (m) => m.notation === '2HK',
        archetypeId: 'crouch_sweep',
        hitzone: 'low',
      },
      {
        game: 'sf6',
        characterId: 'ryu',
        pick: (m) => m.notation === '236LP',
        archetypeId: 'fireball_projectile',
        hitzone: 'mid',
      },
      {
        game: 'sf6',
        characterId: 'ryu',
        pick: (m) => m.notation === '623HP',
        archetypeId: 'rising_dp',
        hitzone: 'mid',
      },
      {
        game: 'sf6',
        characterId: 'ryu',
        pick: (m) => m.name === 'Shinku Hadoken',
        superFinisherArchetype: 'super_beam_pillar',
        hitzone: 'mid',
      },
      {
        game: 'tekken8',
        characterId: 'jin',
        pick: (m) => m.notation === '1' && m.name === 'Jab',
        archetypeId: 'stand_light',
        hitzone: 'high',
      },
      {
        game: 'tekken8',
        characterId: 'jin',
        pick: (m) => m.notation === 'd+4',
        archetypeId: 'crouch_sweep',
        hitzone: 'low',
      },
      {
        game: 'tekken8',
        characterId: 'jin',
        pick: (m) => m.name === 'Electric Wind Hook Fist',
        archetypeId: 'rising_dp',
        hitzone: 'high',
      },
      {
        game: 'strive',
        characterId: 'sol',
        pick: (m) => m.notation === '5P',
        archetypeId: 'stand_light',
        hitzone: 'mid',
      },
      {
        game: 'strive',
        characterId: 'sol',
        pick: (m) => m.notation === '2D',
        archetypeId: 'crouch_sweep',
        hitzone: 'low',
      },
      {
        game: 'strive',
        characterId: 'sol',
        pick: (m) => m.name === 'Gun Flame' && m.notation === '236P',
        archetypeId: 'fireball_projectile',
        hitzone: 'mid',
      },
      {
        game: 'strive',
        characterId: 'sol',
        pick: (m) => m.name === 'Tyrant Rave',
        superFinisherArchetype: 'super_rush_flurry',
        hitzone: 'mid',
      },
      {
        game: '2xko',
        characterId: 'ahri',
        pick: (m) => m.notation === '5L',
        archetypeId: 'stand_light',
        hitzone: 'mid',
      },
      {
        game: '2xko',
        characterId: 'ahri',
        pick: (m) => m.notation === '2H',
        archetypeId: 'crouch_sweep',
        hitzone: 'low',
      },
      {
        game: '2xko',
        characterId: 'ahri',
        pick: (m) => m.notation === 'Super1',
        superFinisherArchetype: 'super_cinematic_strike',
        hitzone: 'mid',
      },
      {
        game: 'tokon',
        characterId: 'spider-man',
        pick: (m) => m.notation === '5L',
        archetypeId: 'stand_light',
        hitzone: 'mid',
      },
      {
        game: 'tokon',
        characterId: 'spider-man',
        pick: (m) => m.notation === '2L',
        archetypeId: 'low_poke',
        hitzone: 'low',
      },
      {
        game: 'tokon',
        characterId: 'spider-man',
        pick: (m) => m.notation === '236L',
        archetypeId: 'fireball_projectile',
        hitzone: 'mid',
      },
      {
        game: 'tokon',
        characterId: 'spider-man',
        pick: (m) => m.name === 'Radioactive Spider',
        superFinisherArchetype: 'super_cinematic_strike',
        hitzone: 'mid',
      },
      {
        game: 'cotw',
        characterId: 'terry',
        pick: (m) => m.notation === 'cl.A',
        archetypeId: 'stand_light',
        hitzone: 'mid',
      },
      {
        game: 'cotw',
        characterId: 'terry',
        pick: (m) => m.notation === '2B',
        archetypeId: 'low_poke',
        hitzone: 'low',
      },
      {
        game: 'cotw',
        characterId: 'terry',
        pick: (m) => m.notation === '236A',
        archetypeId: 'fireball_projectile',
        hitzone: 'mid',
      },
      {
        game: 'cotw',
        characterId: 'terry',
        pick: (m) => m.notation === '214A',
        archetypeId: 'lunging_rush',
        hitzone: 'mid',
      },
      {
        game: 'cotw',
        characterId: 'marco-rodrigues',
        pick: (m) => m.name === 'Super Kyokugen Kouhou' && m.notation === '236236B',
        superFinisherArchetype: 'super_rising_launcher',
        hitzone: 'mid',
      },
      {
        game: 'bbcf',
        characterId: 'ragna-the-bloodedge',
        pick: (m) => m.notation === '5A',
        archetypeId: 'stand_light',
        hitzone: 'mid',
      },
      {
        game: 'bbcf',
        characterId: 'ragna-the-bloodedge',
        pick: (m) => m.notation === '2D',
        archetypeId: 'crouch_sweep',
        hitzone: 'low',
      },
      {
        game: 'bbcf',
        characterId: 'ragna-the-bloodedge',
        pick: (m) => m.name === 'Carnage Scissors',
        superFinisherArchetype: 'super_rush_flurry',
        hitzone: 'mid',
      },
      {
        game: 'mbtl',
        characterId: 'shiki-tohno',
        pick: (m) => m.notation === '5A',
        archetypeId: 'stand_light',
        hitzone: 'low',
      },
      {
        game: 'mbtl',
        characterId: 'shiki-tohno',
        pick: (m) => m.notation === '2C',
        archetypeId: 'crouch_sweep',
        hitzone: 'low',
      },
      {
        game: 'mbtl',
        characterId: 'shiki-tohno',
        pick: (m) => m.notation === '623A',
        archetypeId: 'rising_dp',
        hitzone: 'mid',
      },
      {
        game: 'mbtl',
        characterId: 'shiki-tohno',
        pick: (m) => m.notation === '236BC',
        superFinisherArchetype: 'super_cinematic_strike',
        hitzone: 'mid',
      },
      {
        game: 'dbfz',
        characterId: 'goku',
        pick: (m) => m.notation === '5L',
        archetypeId: 'stand_light',
        hitzone: 'mid',
      },
      {
        game: 'dbfz',
        characterId: 'goku',
        pick: (m) => m.notation === '2H',
        archetypeId: 'launcher',
        hitzone: 'mid',
      },
      {
        game: 'dbfz',
        characterId: 'goku',
        pick: (m) => m.notation === '6M',
        archetypeId: 'overhead',
        hitzone: 'high',
      },
      {
        game: 'dbfz',
        characterId: 'goku',
        pick: (m) => m.notation === '236S',
        archetypeId: 'fireball_projectile',
        hitzone: 'mid',
      },
      {
        game: 'dbfz',
        characterId: 'goku',
        pick: (m) => m.name === 'x3 Kaioken Kamehameha',
        superFinisherArchetype: 'super_beam_pillar',
        hitzone: 'mid',
      },
      {
        game: 'umvc3',
        characterId: 'zero',
        pick: (m) => m.notation === '5L',
        archetypeId: 'stand_light',
        hitzone: 'mid',
      },
      {
        game: 'umvc3',
        characterId: 'zero',
        pick: (m) => m.notation === '2H',
        archetypeId: 'launcher',
        hitzone: 'mid',
      },
      {
        game: 'umvc3',
        characterId: 'zero',
        pick: (m) => m.notation === '236X',
        archetypeId: 'fireball_projectile',
        hitzone: 'mid',
      },
      {
        game: 'umvc3',
        characterId: 'nova',
        pick: (m) => m.name === 'Super Nova',
        superFinisherArchetype: 'super_trap_aoe',
        hitzone: 'mid',
      },
      {
        game: 'usf4',
        characterId: 'ryu',
        pick: (m) => m.notation === 'Close LP',
        archetypeId: 'stand_light',
        hitzone: 'mid',
      },
      {
        game: 'usf4',
        characterId: 'ryu',
        pick: (m) => m.notation === 'Crouch HK',
        archetypeId: 'crouch_sweep',
        hitzone: 'low',
      },
      {
        game: 'usf4',
        characterId: 'ryu',
        pick: (m) => m.notation === 'Hadoken',
        archetypeId: 'fireball_projectile',
        hitzone: 'mid',
      },
      {
        game: 'usf4',
        characterId: 'ryu',
        pick: (m) => m.name === 'Shinku Hadoken',
        superFinisherArchetype: 'super_beam_pillar',
        hitzone: 'mid',
      },
      {
        game: 'mk1',
        characterId: 'liu-kang',
        pick: (m) => m.notation === '1' && m.name === 'Standing Front Punch',
        archetypeId: 'stand_light',
        hitzone: 'high',
      },
      {
        game: 'mk1',
        characterId: 'liu-kang',
        pick: (m) => m.notation === 'BF1' && m.name === 'Cosmic Flame',
        archetypeId: 'fireball_projectile',
        hitzone: 'high',
      },
      {
        game: 'mk1',
        characterId: 'liu-kang',
        pick: (m) => m.name === 'Ultimate Power',
        superFinisherArchetype: 'super_cinematic_strike',
        hitzone: 'high',
      },
    ]

    const seenGames = new Set<GameId>()
    for (const sample of samples) {
      const move = findMove(sample.game, sample.characterId, sample.pick)
      const before = snapshot(move)
      const spec = getMoveVisualSpec(move, sample.game)
      expect(snapshot(move), `${sample.game} ${move.notation} mutated`).toBe(before)
      expect(spec.visualProfile.gameId).toBe(sample.game)
      expect(spec.hitzone, `${sample.game} ${move.name} hitzone`).toBe(sample.hitzone)
      expect(spec.hitstopFrames).toBeGreaterThan(0)
      expect(spec.jugglePopHeight).toBeGreaterThanOrEqual(0)
      if (sample.archetypeId) {
        expect(spec.archetypeId, `${sample.game} ${move.name}`).toBe(sample.archetypeId)
        expect(spec.superFinisherArchetype).toBeUndefined()
      }
      if (sample.superFinisherArchetype) {
        expect(spec.superFinisherArchetype, `${sample.game} ${move.name}`).toBe(sample.superFinisherArchetype)
      }
      seenGames.add(sample.game)
    }
    expect([...seenGames].sort()).toEqual([...GAME_IDS].sort())
  })

  it('does not treat 236236 supers or DI cancel notes as dragon punches or Drive Impact', () => {
    const shinku = findMove('sf6', 'ryu', (m) => m.name === 'Shinku Hadoken')
    const shinkuSpec = getMoveVisualSpec(shinku, 'sf6')
    expect(shinku.notation).toBe('236236P')
    expect(shinkuSpec.archetypeId).toBe('fireball_projectile')
    expect(shinkuSpec.superFinisherArchetype).toBe('super_beam_pillar')

    const chunLiJab = findMove('sf6', 'chun-li', (m) => m.notation === '5LP')
    expect(chunLiJab.notes ?? '').toMatch(/DI cancel/)
    expect(getMoveVisualSpec(chunLiJab, 'sf6').archetypeId).toBe('stand_light')
  })

  it('classifies throws from wiki guard/category without inventing frame numbers', () => {
    const move = findMove('sf6', 'ryu', (m) => m.name === 'Shoulder Throw')
    const spec = getMoveVisualSpec(move, 'sf6')
    expect(spec.hitzone).toBe('throw')
    expect(spec.archetypeId).toBe('normal_throw')
    expect(move.startup).toBe('5')
    expect(move.active).toBe('3')
    expect(move.recovery).toBe('23')
  })
})
