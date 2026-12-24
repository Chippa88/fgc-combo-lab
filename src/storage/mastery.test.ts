import { describe, expect, it } from 'vitest'
import {
  emptyMastery,
  masteryStatus,
  mergeMastery,
  recordMastery,
  recordRates,
} from './mastery'

describe('move mastery telemetry', () => {
  it('tracks attempts, clears, perfect clears, and streak', () => {
    let state = {}
    state = recordMastery(state, {
      gameId: 'sf6',
      characterId: 'chun-li',
      entryId: '2MK',
      entryType: 'move',
      ok: true,
      perfect: false,
      controllerType: 'Hitbox',
      at: '2026-12-24T00:00:00.000Z',
    })
    state = recordMastery(state, {
      gameId: 'sf6',
      characterId: 'chun-li',
      entryId: '2MK',
      entryType: 'move',
      ok: true,
      perfect: true,
      controllerType: 'Hitbox',
      at: '2026-12-24T00:01:00.000Z',
    })
    const row = Object.values(state)[0]!
    expect(row.attempts).toBe(2)
    expect(row.clears).toBe(2)
    expect(row.perfectClears).toBe(1)
    expect(row.bestStreak).toBe(2)
    expect(masteryStatus(row)).toBe('perfect')
    expect(recordRates(row).label).toBe('100% Consistent · 50% Perfect')
  })

  it('hides mastery rates until a move has recorded reps', () => {
    expect(recordRates(undefined).label).toBe('')
    expect(recordRates(emptyMastery('sf6', 'chun-li', '2MK', 'move')).label).toBe('')
  })

  it('adds unsynced local reps onto the cloud baseline instead of dropping them', () => {
    const baseline = {
      'sf6:chun-li:move:2MK': {
        ...emptyMastery('sf6', 'chun-li', '2MK', 'move'),
        attempts: 4,
        clears: 3,
        perfectClears: 1,
        bestStreak: 2,
      },
    }
    const local = {
      'sf6:chun-li:move:2MK': {
        ...emptyMastery('sf6', 'chun-li', '2MK', 'move'),
        attempts: 7,
        clears: 5,
        perfectClears: 2,
        bestStreak: 3,
      },
    }
    const remote = {
      'sf6:chun-li:move:2MK': {
        ...emptyMastery('sf6', 'chun-li', '2MK', 'move'),
        attempts: 6,
        clears: 4,
        perfectClears: 2,
        bestStreak: 2,
      },
    }
    const merged = mergeMastery(local, remote, baseline)['sf6:chun-li:move:2MK']
    expect(merged.attempts).toBe(9)
    expect(merged.clears).toBe(6)
    expect(merged.perfectClears).toBe(3)
    expect(merged.bestStreak).toBe(3)
  })
})
