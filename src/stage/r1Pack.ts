import { publicAssetUrl } from '../data/publicUrl'
import type { PoseId } from '../data/movePose'
import placement from './r1Placement.json'

export const R1_FIGHTER_POSES = [
  'idle_stance',
  'stand_jab',
  'crouch_kick',
  'knee_strike',
  'high_kick',
  'hitstun',
] as const

export const R1_PARTNER_STATES = ['idle', 'hit_heavy', 'wink'] as const

export type R1FighterPose = (typeof R1_FIGHTER_POSES)[number]
export type R1PartnerState = (typeof R1_PARTNER_STATES)[number]
export type R1PoseId = R1FighterPose | R1PartnerState

export interface R1PosePlacement {
  label: string
  path: string
  width: number
  height: number
  anchorPx: [number, number]
  anchorType: string
  examplePositionPx: [number, number]
  scale: number
  contactPx: [number, number] | null
}

export interface R1Placement {
  designSize: [number, number]
  referenceFloorY: number
  camera: {
    plate: string
    drawAt: [number, number, number, number]
    bottomFill: string
    titleCenter: [number, number]
    titleScale: number
    titleSize: [number, number]
    topRailPx: number
    practiceFloorPx: number
    lowerRailPx: number
  }
  poses: Record<R1PoseId, R1PosePlacement>
}

export const R1_PLACEMENT = placement as unknown as R1Placement

export function r1AssetUrl(path: string): string {
  return publicAssetUrl(path)
}

export function r1Pose(id: R1PoseId): R1PosePlacement {
  return R1_PLACEMENT.poses[id]
}

export function mapFighterPose(pose: PoseId, hitstun: boolean): R1FighterPose {
  if (hitstun || pose === 'hitstun' || pose === 'knockdown') return 'hitstun'
  if (pose === 'crouch_idle' || pose === 'crouch_light' || pose === 'crouch_heavy' || pose === 'crouch_low_sweep') {
    return pose === 'crouch_idle' ? 'idle_stance' : 'crouch_kick'
  }
  if (pose === 'stand_light') return 'stand_jab'
  if (pose === 'stand_medium' || pose === 'overhead' || pose === 'command_grab_throw') return 'knee_strike'
  if (
    pose === 'stand_heavy' ||
    pose === 'dp_rising_aa' ||
    pose === 'super_flash' ||
    pose === 'rush_dash_special'
  ) {
    return 'high_kick'
  }
  return 'idle_stance'
}

export function mapPartnerState(input: {
  success: boolean
  reacting: boolean
}): R1PartnerState {
  if (input.success) return 'wink'
  if (input.reacting) return 'hit_heavy'
  return 'idle'
}

export function resolvePoseImage<T>(
  images: Partial<Record<string, T>>,
  requested: string,
  fallback: string,
): T | null {
  return images[requested] ?? images[fallback] ?? null
}

export interface ActorDraw {
  x: number
  y: number
  width: number
  height: number
  mirror: boolean
}

export function actorDrawRect(
  pose: R1PosePlacement,
  stageX: number,
  stageY: number,
  stageScale: number,
  facing: 1 | -1,
): ActorDraw {
  const scale = pose.scale * stageScale
  const width = pose.width * scale
  const height = pose.height * scale
  const anchorX = pose.anchorPx[0] * scale
  const anchorY = pose.anchorPx[1] * scale
  const mirror = facing < 0
  const x = mirror ? stageX - (width - anchorX) : stageX - anchorX
  const y = stageY - anchorY
  return { x, y, width, height, mirror }
}

export function fitStagePlate(cssW: number, cssH: number): {
  scale: number
  originX: number
  originY: number
  plateW: number
  plateH: number
  floorY: number
  fighterX: number
  partnerX: number
} {
  const plateW = R1_PLACEMENT.camera.drawAt[2]
  const plateH = R1_PLACEMENT.camera.drawAt[3]
  const scale = Math.min(cssW / plateW, cssH / plateH)
  const originX = (cssW - plateW * scale) / 2
  const originY = (cssH - plateH * scale) / 2
  return {
    scale,
    originX,
    originY,
    plateW: plateW * scale,
    plateH: plateH * scale,
    floorY: originY + R1_PLACEMENT.referenceFloorY * scale,
    fighterX: originX + R1_PLACEMENT.poses.idle_stance.examplePositionPx[0] * scale,
    partnerX: originX + R1_PLACEMENT.poses.idle.examplePositionPx[0] * scale,
  }
}
