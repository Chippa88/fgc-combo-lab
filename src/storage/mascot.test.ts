import { describe, expect, it } from 'vitest'
import { publicAssetUrl } from '../data/publicUrl'
import {
  DEFAULT_MASCOT_ENABLED,
  MASCOT_STORAGE_KEY,
  coachMascotSrc,
  loadMascotEnabled,
  mascotVisible,
  saveMascotEnabled,
} from './mascot'

describe('coach mascot preference', () => {
  it('defaults to enabled and persists the toggle', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value)
      },
    }
    expect(DEFAULT_MASCOT_ENABLED).toBe(true)
    expect(loadMascotEnabled(storage)).toBe(true)
    saveMascotEnabled(false, storage)
    expect(store.get(MASCOT_STORAGE_KEY)).toBe('0')
    expect(loadMascotEnabled(storage)).toBe(false)
    saveMascotEnabled(true, storage)
    expect(loadMascotEnabled(storage)).toBe(true)
  })

  it('hides the badge whenever stealth is active or the toggle is off', () => {
    expect(mascotVisible({ enabled: true, stealth: false })).toBe(true)
    expect(mascotVisible({ enabled: true, stealth: true })).toBe(false)
    expect(mascotVisible({ enabled: false, stealth: false })).toBe(false)
  })

  it('loads mascot-coach.webp through the Vite base path', () => {
    expect(coachMascotSrc('/')).toBe('/mascot-coach.webp')
    expect(coachMascotSrc('/fgc-combo-lab/')).toBe('/fgc-combo-lab/mascot-coach.webp')
    expect(publicAssetUrl('mascot-coach.webp', './')).toBe('./mascot-coach.webp')
  })
})
