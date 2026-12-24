import { publicAssetUrl } from '../data/publicUrl'
import rigManifest from './rigManifest.json'
import { OC_ALL_PART_IDS, OC_ATLAS, type OcAnyPartId } from './ocRig'
import { MASCOT_STATES, type MascotState } from './dummyMascot'
import { VFX_SPRITE_IDS, type VfxSpriteId } from './vfxSprites'
import { OC_SPRITE_FILES, OC_SPRITE_IDS, type OcSpriteId } from './ocSprites'

export const HUD_ASSET_FILES = {
  p1Avatar: 'assets/hud/p1-avatar.webp',
  timerHex: 'assets/hud/timer-hex-infinity.webp',
  clearStamp: 'assets/hud/stamp-clear-2star.webp',
} as const

export function assetUrl(file: string): string {
  return publicAssetUrl(file)
}

export function stageAssetUrls(): string[] {
  return [
    rigManifest.stage.trainingRoomBg.file,
    rigManifest.cutin.lvl1.file,
    rigManifest.cutin.lvl3.file,
    ...(OC_ATLAS ? [OC_ATLAS.file] : []),
    ...OC_ALL_PART_IDS.map((id) => rigManifest.oc.parts[id].file),
    ...MASCOT_STATES.map((id) => rigManifest.dummy.mascot[id].file),
    ...VFX_SPRITE_IDS.map((id) => rigManifest.vfx[id].file),
    ...OC_SPRITE_IDS.map((id) => OC_SPRITE_FILES[id]),
    HUD_ASSET_FILES.p1Avatar,
    HUD_ASSET_FILES.timerHex,
    HUD_ASSET_FILES.clearStamp,
  ]
}

export function ocPartUrl(id: OcAnyPartId): string {
  return assetUrl(rigManifest.oc.parts[id].file)
}

export function ocAtlasUrl(): string | null {
  return OC_ATLAS ? assetUrl(OC_ATLAS.file) : null
}

export function mascotUrl(id: MascotState): string {
  return assetUrl(rigManifest.dummy.mascot[id].file)
}

export function vfxUrl(id: VfxSpriteId): string {
  return assetUrl(rigManifest.vfx[id].file)
}

export function cutInUrl(level: 1 | 3): string {
  return assetUrl(level === 3 ? rigManifest.cutin.lvl3.file : rigManifest.cutin.lvl1.file)
}

export function trainingRoomUrl(): string {
  return assetUrl(rigManifest.stage.trainingRoomBg.file)
}

export function ocSpriteUrl(id: OcSpriteId): string {
  return assetUrl(OC_SPRITE_FILES[id])
}

export function hudAssetUrl(file: (typeof HUD_ASSET_FILES)[keyof typeof HUD_ASSET_FILES]): string {
  return assetUrl(file)
}
