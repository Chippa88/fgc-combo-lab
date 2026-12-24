import { describe, expect, it } from 'vitest'
import { GAME_IDS } from './types'
import { GAME_TIMING, gameTimingWindows } from './gameTiming'
import { windowFor } from './recognizer'

describe('per-game cancel and link timing', () => {
  it('defines a timing table for every supported game', () => {
    for (const gameId of GAME_IDS) {
      expect(GAME_TIMING[gameId].gameId).toBe(gameId)
      expect(GAME_TIMING[gameId].cancelMax).toBeGreaterThan(0)
      expect(GAME_TIMING[gameId].linkMax).toBeGreaterThan(0)
    }
  })

  it('does not use one uniform 22f/18f window for every game', () => {
    const sf6 = gameTimingWindows('sf6', 'standard')
    const tekken = gameTimingWindows('tekken8', 'standard')
    const strive = gameTimingWindows('strive', 'standard')
    expect(sf6.cancelMax).toBe(18)
    expect(sf6.linkMax).toBe(14)
    expect(tekken.cancelMax).toBe(16)
    expect(tekken.linkMax).toBe(12)
    expect(strive.cancelMax).toBe(20)
    expect(strive.linkMax).toBe(15)
    expect(new Set([sf6.cancelMax, tekken.cancelMax, strive.cancelMax]).size).toBe(3)
    expect(sf6.cancelMax).not.toBe(22)
    expect(sf6.linkMax).not.toBe(18)
  })

  it('feeds those per-game windows into combo timing validation', () => {
    const step = { id: 'b', name: 'Special', notation: '236P', motion: 'qcf' as const, buttons: ['P'] }
    const prev = { id: 'a', name: 'Normal', notation: '5P', motion: 'none' as const, buttons: ['P'] }
    const sf6 = windowFor(step, prev, 'standard', 100, 'sf6')
    const tekken = windowFor(step, prev, 'standard', 100, 'tekken8')
    expect(sf6.max).toBe(18)
    expect(tekken.max).toBe(16)
    expect(sf6.max).not.toBe(tekken.max)
  })
})
