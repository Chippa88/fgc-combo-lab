import { describe, expect, it } from 'vitest'
import { modeAfterCharacterSwitch, modeAfterGameSwitch } from './modePreserve'

describe('drill mode preservation', () => {
  it('keeps Motion Lab, Custom, Moves, Rehearsal, and Legendary when switching games', () => {
    expect(modeAfterGameSwitch('lab')).toBe('lab')
    expect(modeAfterGameSwitch('custom')).toBe('custom')
    expect(modeAfterGameSwitch('moves')).toBe('moves')
    expect(modeAfterGameSwitch('rehearsal')).toBe('rehearsal')
    expect(modeAfterGameSwitch('legendary')).toBe('legendary')
    expect(modeAfterGameSwitch('trials')).toBe('trials')
  })

  it('keeps the active drill mode when switching characters', () => {
    expect(modeAfterCharacterSwitch('lab')).toBe('lab')
    expect(modeAfterCharacterSwitch('moves')).toBe('moves')
    expect(modeAfterCharacterSwitch('custom')).toBe('custom')
    expect(modeAfterCharacterSwitch('rehearsal')).toBe('rehearsal')
    expect(modeAfterCharacterSwitch('trials')).toBe('trials')
  })
})
