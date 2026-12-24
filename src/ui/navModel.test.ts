import { describe, expect, it } from 'vitest'
import {
  PRIMARY_TABS,
  TRAIN_SUBMODES,
  isTrainMode,
  primaryTabForMode,
} from './navModel'

describe('primary navigation', () => {
  it('exposes four primary tabs', () => {
    expect(PRIMARY_TABS.map((tab) => tab.id)).toEqual(['train', 'moves', 'custom', 'profile'])
  })

  it('maps every drill mode onto Train and keeps Move-Dex, Custom, and Profile distinct', () => {
    expect(primaryTabForMode('trials')).toBe('train')
    expect(primaryTabForMode('lab')).toBe('train')
    expect(primaryTabForMode('moves')).toBe('train')
    expect(primaryTabForMode('rehearsal')).toBe('train')
    expect(primaryTabForMode('legendary')).toBe('train')
    expect(primaryTabForMode('boss')).toBe('train')
    expect(primaryTabForMode('movedex')).toBe('moves')
    expect(primaryTabForMode('custom')).toBe('custom')
    expect(primaryTabForMode('stats')).toBe('profile')
    expect(primaryTabForMode('profile')).toBe('profile')
  })

  it('keeps Train sub-modes wired to the existing drill modes', () => {
    expect(TRAIN_SUBMODES.map((mode) => mode.id)).toEqual([
      'trials',
      'moves',
      'lab',
      'rehearsal',
      'legendary',
      'boss',
    ])
    expect(isTrainMode('trials')).toBe(true)
    expect(isTrainMode('custom')).toBe(false)
    expect(isTrainMode('movedex')).toBe(false)
  })
})
