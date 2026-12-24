import { describe, expect, it } from 'vitest'
import { shouldShowE2eControls } from './e2eFlag'

describe('E2E control visibility', () => {
  it('hides E2E buttons unless the explicit e2e=1 query flag is set in development', () => {
    expect(shouldShowE2eControls('', true)).toBe(false)
    expect(shouldShowE2eControls('?foo=1', true)).toBe(false)
    expect(shouldShowE2eControls('?e2e=1', true)).toBe(true)
  })

  it('never shows E2E buttons in production, even with the query flag', () => {
    expect(shouldShowE2eControls('?e2e=1', false)).toBe(false)
    expect(shouldShowE2eControls('', false)).toBe(false)
  })
})
