import { describe, expect, it } from 'vitest'
import { playGuardBlock, playSuperFlash, playWhiff } from './sfx'

describe('frame-locked training cues', () => {
  it('no-ops guard, whiff, and super cues when audio is muted', () => {
    expect(() => playGuardBlock(false)).not.toThrow()
    expect(() => playWhiff(false)).not.toThrow()
    expect(() => playSuperFlash(false)).not.toThrow()
  })
})
