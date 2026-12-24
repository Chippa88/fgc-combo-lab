import { describe, expect, it } from 'vitest'
import { HISTORY_VISIBLE_CAP, visibleHistory } from './historyDisplay'

describe('training input history cap', () => {
  it('keeps newest-first entries and never renders more than 10 rows', () => {
    const entries = Array.from({ length: 24 }, (_, i) => ({ id: i + 1 }))
    const visible = visibleHistory(entries)
    expect(HISTORY_VISIBLE_CAP).toBe(10)
    expect(visible).toHaveLength(10)
    expect(visible[0]?.id).toBe(1)
    expect(visible[9]?.id).toBe(10)
  })

  it('returns the full list when fewer than the cap are present', () => {
    const entries = [{ id: 1 }, { id: 2 }]
    expect(visibleHistory(entries)).toEqual(entries)
  })
})
