import { afterEach, describe, expect, it } from 'vitest'
import {
  cycleAudioMode,
  getSfxEngineState,
  playSfx,
  setAudioMode,
  setStealthAudioLock,
  sfxAudible,
  toggleQuickMute,
} from './sfxEngine'

afterEach(() => {
  setStealthAudioLock(false)
  setAudioMode('sfx')
})

describe('procedural sfx engine mute and stealth lock', () => {
  it('toggles quick mute with M-equivalent helper and restores the prior mode', () => {
    setAudioMode('sfx')
    expect(toggleQuickMute()).toBe('mute')
    expect(sfxAudible()).toBe(false)
    expect(playSfx('hit_light', true)).toBe(false)
    expect(toggleQuickMute()).toBe('sfx')
    expect(getSfxEngineState().mode).toBe('sfx')
  })

  it('cycles BGM+SFX, SFX, and Mute labels', () => {
    setAudioMode('bgm_sfx')
    expect(cycleAudioMode()).toBe('sfx')
    expect(cycleAudioMode()).toBe('mute')
    expect(cycleAudioMode()).toBe('bgm_sfx')
  })

  it('hard-mutes and locks output while Stealth Mode is active', () => {
    setAudioMode('bgm_sfx')
    setStealthAudioLock(true)
    const locked = getSfxEngineState()
    expect(locked.stealthLocked).toBe(true)
    expect(locked.mode).toBe('mute')
    expect(sfxAudible()).toBe(false)
    expect(playSfx('trial_clear', true)).toBe(false)
    expect(playSfx('boss_warning', true)).toBe(false)
    setAudioMode('sfx')
    expect(getSfxEngineState().mode).toBe('mute')
    setStealthAudioLock(false)
    expect(getSfxEngineState().stealthLocked).toBe(false)
    expect(getSfxEngineState().mode).toBe('sfx')
  })
})
