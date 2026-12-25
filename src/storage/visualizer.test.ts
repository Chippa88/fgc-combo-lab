import { describe, expect, it } from 'vitest'
import { DEFAULT_VISUALIZER, keycapLabel, loadVisualizer } from './visualizer'

describe('input visualizer settings', () => {
  it('defaults to leverless, medium scale, 85% opacity, and stage placement', () => {
    expect(DEFAULT_VISUALIZER).toEqual({
      layout: 'leverless',
      scale: 'm',
      opacity: 85,
      placement: 'stage',
      showMacros: false,
    })
    expect(loadVisualizer().layout).toBe('leverless')
  })

  it('prints compact keycap labels from keyboard codes', () => {
    expect(keycapLabel('KeyW')).toBe('W')
    expect(keycapLabel('Numpad4')).toBe('4')
    expect(keycapLabel('Space')).toBe('Spc')
  })
})
