import type { GameVisualProfile } from './moveVisualMapper'
import type { VfxStyle } from './stageVfx'

export const VFX_SPRITE_IDS = [
  'hit_crimson',
  'slash_pink',
  'petals_perfect',
  'electric_cyan',
  'guard_hex',
  'aura_crimson',
  'swipe_silver',
  'dust_puff',
] as const

export type VfxSpriteId = (typeof VFX_SPRITE_IDS)[number]

export function hitSpriteForProfile(profile: GameVisualProfile): VfxSpriteId {
  if (profile.vfxPack === 'tekken_electric') return 'electric_cyan'
  if (profile.vfxPack === 'sf6_paint') return 'hit_crimson'
  if (profile.vfxPack === 'arc_slash_heavy' || profile.vfxPack === 'melty_circuit') return 'slash_pink'
  return 'swipe_silver'
}

export function slashSpriteForStyle(style: VfxStyle): VfxSpriteId {
  if (style === 'cel_slash') return 'slash_pink'
  if (style === 'electric_burst') return 'electric_cyan'
  if (style === 'ink_paint') return 'hit_crimson'
  return 'swipe_silver'
}

export function eventSprite(event: 'hit' | 'block' | 'whiff' | 'perfect' | 'landing' | 'super', profile: GameVisualProfile): VfxSpriteId {
  if (event === 'block') return 'guard_hex'
  if (event === 'perfect') return 'petals_perfect'
  if (event === 'landing' || event === 'whiff') return 'dust_puff'
  if (event === 'super') return 'aura_crimson'
  return hitSpriteForProfile(profile)
}
