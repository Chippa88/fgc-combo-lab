import { describe, expect, it } from 'vitest'
import { shouldShowE2eControls } from './e2eFlag'

describe('E2E control visibility', () => {
  it('shows E2E buttons in development without a query flag', () => {
    expect(shouldShowE2eControls('', true)).toBe(true)
    expect(shouldShowE2eControls('?foo=1', true)).toBe(true)
  })

  it('shows E2E buttons in production only with debug=1', () => {
    expect(shouldShowE2eControls('?debug=1', false)).toBe(true)
    expect(shouldShowE2eControls('debug=1', false)).toBe(true)
    expect(shouldShowE2eControls('?e2e=1', false)).toBe(false)
    expect(shouldShowE2eControls('', false)).toBe(false)
    expect(shouldShowE2eControls('?debug=0', false)).toBe(false)
  })
})
