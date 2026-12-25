import { describe, expect, it } from 'vitest'
import {
  DEFAULT_COMFORT,
  DEFAULT_GRAPHICS,
  loadComfort,
  loadGraphics,
  saveComfort,
  saveGraphics,
  stageRasterForPreset,
} from './graphics'

function memoryStorage() {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
  }
}

describe('graphics presets', () => {
  it('defaults to Standard and persists Lite / Enhanced independently of comfort flags', () => {
    const storage = memoryStorage()
    expect(DEFAULT_GRAPHICS.preset).toBe('standard')
    expect(loadGraphics(storage).preset).toBe('standard')
    saveGraphics({ preset: 'lite' }, storage)
    saveComfort({ skipIntro: true, reducedMotion: true, mute: true }, storage)
    expect(loadGraphics(storage).preset).toBe('lite')
    expect(loadComfort(storage)).toEqual({ skipIntro: true, reducedMotion: true, mute: true })
    saveGraphics({ preset: 'enhanced' }, storage)
    expect(loadGraphics(storage).preset).toBe('enhanced')
    expect(loadComfort(storage).mute).toBe(true)
    expect(DEFAULT_COMFORT).toEqual({ skipIntro: false, reducedMotion: false, mute: false })
  })

  it('changes only stage raster size across Lite, Standard, and Enhanced', () => {
    const lite = stageRasterForPreset('lite', 1280, 432, 2)
    const standard = stageRasterForPreset('standard', 1280, 432, 2)
    const enhanced = stageRasterForPreset('enhanced', 1280, 432, 2)
    expect(lite.backingW).toBeLessThanOrEqual(960)
    expect(lite.backingH).toBeLessThanOrEqual(540)
    expect(standard.backingW).toBeLessThanOrEqual(1280)
    expect(standard.backingH).toBeLessThanOrEqual(720)
    expect(enhanced.backingW).toBeLessThanOrEqual(1920)
    expect(enhanced.backingH).toBeLessThanOrEqual(1080)
    expect(enhanced.backingW).toBeGreaterThan(standard.backingW)
    expect(lite.backingW).toBeLessThan(standard.backingW)
  })

  it('caps Standard at 720p and Enhanced at 1080p on a 1920-wide stage', () => {
    const lite = stageRasterForPreset('lite', 1920, 500, 2)
    const standard = stageRasterForPreset('standard', 1920, 500, 2)
    const enhanced = stageRasterForPreset('enhanced', 1920, 500, 2)
    expect(lite.backingW).toBeLessThanOrEqual(960)
    expect(standard.backingW).toBeLessThanOrEqual(1280)
    expect(standard.drawScale).toBeLessThanOrEqual(1.5)
    expect(enhanced.backingW).toBe(1920)
    expect(enhanced.drawScale).toBe(1)
  })
})
