import { describe, expect, it } from 'vitest'
import { DEFAULT_VISUALIZER, loadVisualizer, saveVisualizer } from './visualizer'

describe('visualizer layout persistence', () => {
  it('defaults to Hitbox and remembers the last controller layout', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value)
      },
    }
    expect(DEFAULT_VISUALIZER.layout).toBe('hitbox')
    expect(loadVisualizer(storage).layout).toBe('hitbox')
    saveVisualizer({ layout: 'fightstick' }, storage)
    expect(loadVisualizer(storage).layout).toBe('fightstick')
    saveVisualizer({ layout: 'wasd' }, storage)
    expect(loadVisualizer(storage).layout).toBe('wasd')
    saveVisualizer({ layout: 'pad' }, storage)
    expect(loadVisualizer(storage).layout).toBe('pad')
  })
})
