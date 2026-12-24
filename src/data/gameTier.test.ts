import { describe, expect, it } from 'vitest'
import { GAME_IDS } from '../engine/types'
import { getGame, ROSTER } from './games'
import { mergeRoster } from './generateTrials'
import { FLAGSHIP_GAME_IDS, gameSupportBadge, gameSupportTier, isFlagshipGame } from './gameTier'

describe('flagship vs beta trial honesty', () => {
  it('marks SF6, Tekken 8, and Strive as Tier 1 Flagship and the other nine games as Tier 2 Beta', () => {
    expect([...FLAGSHIP_GAME_IDS]).toEqual(['sf6', 'tekken8', 'strive'])
    expect(gameSupportTier('sf6')).toBe('flagship')
    expect(gameSupportTier('tekken8')).toBe('flagship')
    expect(gameSupportTier('strive')).toBe('flagship')
    const beta = GAME_IDS.filter((id) => !isFlagshipGame(id))
    expect(beta).toHaveLength(9)
    for (const gameId of beta) {
      expect(gameSupportTier(gameId)).toBe('beta')
      expect(gameSupportBadge(gameId)).toBe('Tier 2 Beta (Move-Dex + Custom Lab)')
    }
    expect(gameSupportBadge('sf6')).toBe('Tier 1 Flagship')
  })

  it('does not invent generateTrials combos for the public roster', () => {
    const game = getGame('sf6')
    const merged = mergeRoster(
      game,
      [
        { id: 'chun-li', name: 'Chun-Li' },
        { id: 'aki', name: 'A.K.I.' },
      ],
      ROSTER.sf6,
      { aki: [] },
    )
    const chun = merged.find((c) => c.id === 'chun-li')
    const aki = merged.find((c) => c.id === 'aki')
    expect(chun?.trials.length).toBeGreaterThan(0)
    expect(aki?.trials).toEqual([])
    expect(aki?.trials.some((trial) => /drill|confirm/i.test(trial.name) && trial.id.includes('-n1'))).toBe(false)
  })

  it('leaves beta-game public trials empty instead of synthetic BnBs', () => {
    const game = getGame('mk1')
    const merged = mergeRoster(game, [{ id: 'liu-kang', name: 'Liu Kang' }], ROSTER.mk1, {})
    expect(merged[0]?.trials).toEqual([])
  })
})
