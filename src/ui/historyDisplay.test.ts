import { describe, expect, it } from 'vitest'
import { HISTORY_VISIBLE_CAP, visibleHistory } from './historyDisplay'

describe('training input history cap', () => {
  it('keeps newest-first entries and never renders more than 12 rows', () => {
    const entries = Array.from({ length: 24 }, (_, i) => ({ id: i + 1 }))
    const visible = visibleHistory(entries)
    expect(HISTORY_VISIBLE_CAP).toBe(12)
    expect(visible).toHaveLength(12)
    expect(visible[0]?.id).toBe(1)
    expect(visible[11]?.id).toBe(12)
  })

  it('returns the full list when fewer than the cap are present', () => {
    const entries = [{ id: 1 }, { id: 2 }]
    expect(visibleHistory(entries)).toEqual(entries)
  })
})
