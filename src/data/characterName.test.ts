import { describe, expect, it } from 'vitest'
import { difficultyTierLabel, formatCharacterDisplayName } from './characterName'

describe('character display names', () => {
  it('spaces initials without rewriting already spaced names', () => {
    expect(formatCharacterDisplayName('C.Viper')).toBe('C. Viper')
    expect(formatCharacterDisplayName('E.Honda')).toBe('E. Honda')
    expect(formatCharacterDisplayName('C. Viper')).toBe('C. Viper')
    expect(formatCharacterDisplayName('Chun-Li')).toBe('Chun-Li')
  })

  it('builds a difficulty tier pill separate from timing stars', () => {
    expect(difficultyTierLabel('Beginner')).toBe('BRONZE · Starter Confirm')
    expect(difficultyTierLabel('Medium', 'silver', 'Link Confirm')).toBe('SILVER · Link Confirm')
  })
})
