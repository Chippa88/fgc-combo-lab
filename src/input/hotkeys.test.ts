import { describe, expect, it } from 'vitest'
import {
  DEFAULT_TRAINER_HOTKEYS,
  isTypingTarget,
  resolveTrainerHotkey,
  shouldIgnorePlayKey,
  shouldSuppressTab,
} from './hotkeys'

function fakeTarget(tag: string, extras: Partial<HTMLElement> = {}): EventTarget {
  return { tagName: tag, isContentEditable: false, ...extras } as unknown as EventTarget
}

describe('trainer hotkey guards', () => {
  it('treats search and text fields as typing targets', () => {
    expect(isTypingTarget(fakeTarget('INPUT'))).toBe(true)
    expect(isTypingTarget(fakeTarget('TEXTAREA'))).toBe(true)
    expect(isTypingTarget(fakeTarget('SELECT'))).toBe(true)
    expect(isTypingTarget(fakeTarget('DIV'))).toBe(false)
  })

  it('does not toggle stealth while typing in a search field', () => {
    const action = resolveTrainerHotkey(
      { code: 'F2', target: fakeTarget('INPUT') },
      DEFAULT_TRAINER_HOTKEYS,
      { capturing: false, practiceActive: true },
    )
    expect(action).toBeNull()
  })

  it('returns trainer focus when Escape is pressed inside a search field', () => {
    const action = resolveTrainerHotkey(
      { code: 'Escape', target: fakeTarget('INPUT') },
      DEFAULT_TRAINER_HOTKEYS,
      { capturing: false, practiceActive: true },
    )
    expect(action).toBe('blurSearch')
  })

  it('ignores bound play keys while typing', () => {
    expect(shouldIgnorePlayKey(fakeTarget('INPUT'))).toBe(true)
    expect(shouldIgnorePlayKey(fakeTarget('BUTTON'))).toBe(false)
  })

  it('suppresses Tab during active practice', () => {
    expect(shouldSuppressTab({ code: 'Tab', target: fakeTarget('BUTTON') }, true)).toBe(true)
    expect(shouldSuppressTab({ code: 'Tab', target: fakeTarget('INPUT') }, true)).toBe(false)
    expect(shouldSuppressTab({ code: 'Tab', target: fakeTarget('BUTTON') }, false)).toBe(false)
  })

  it('maps retry, jump, and rhythm defaults', () => {
    expect(
      resolveTrainerHotkey(
        { code: 'F8', target: fakeTarget('BODY') },
        DEFAULT_TRAINER_HOTKEYS,
        { capturing: false, practiceActive: true },
      ),
    ).toBe('retry')
    expect(
      resolveTrainerHotkey(
        { code: 'Slash', target: fakeTarget('BODY') },
        DEFAULT_TRAINER_HOTKEYS,
        { capturing: false, practiceActive: true },
      ),
    ).toBe('quickJump')
  })
})
