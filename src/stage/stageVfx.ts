import type { GameVisualProfile, Hitzone, MoveVisualSpec } from './moveVisualMapper'

export type VfxStyle = 'cel_slash' | 'electric_burst' | 'ink_paint' | 'combat_flash'

export interface PresentationFlags {
  stealth?: boolean
  reducedMotion?: boolean
  frameClean?: boolean
}

export interface PresentationVfx {
  style: VfxStyle
  pack: string
  hitzone: Hitzone
  hitzoneVisible: boolean
  flashesEnabled: boolean
  petalsEnabled: boolean
  slashTrailsEnabled: boolean
}

const PACK_STYLE: Record<string, VfxStyle> = {
  arc_slash_heavy: 'cel_slash',
  melty_circuit: 'cel_slash',
  tekken_electric: 'electric_burst',
  sf6_paint: 'ink_paint',
  snk_flame: 'combat_flash',
  tag_burst: 'combat_flash',
}

export function vfxStyleForPack(pack: string): VfxStyle {
  return PACK_STYLE[pack] ?? 'combat_flash'
}

export function vfxStyleForProfile(profile: GameVisualProfile): VfxStyle {
  return vfxStyleForPack(profile.vfxPack)
}

export function presentationVfx(spec: MoveVisualSpec, flags: PresentationFlags = {}): PresentationVfx {
  const quiet = Boolean(flags.stealth || flags.reducedMotion)
  return {
    style: vfxStyleForProfile(spec.visualProfile),
    pack: spec.visualProfile.vfxPack,
    hitzone: spec.hitzone,
    hitzoneVisible: true,
    flashesEnabled: !quiet,
    petalsEnabled: !quiet && Boolean(flags.frameClean),
    slashTrailsEnabled: !quiet,
  }
}
