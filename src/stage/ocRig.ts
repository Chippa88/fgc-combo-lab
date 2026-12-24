import type { VisualCadence, VisualStance } from './moveVisualMapper'
import type { FighterPose, Joint } from '../ui/fighterRig'
import rigManifest from './rigManifest.json'

export const OC_PART_IDS = [
  'ponytail',
  'ribbon',
  'thigh_back',
  'shin_back',
  'torso',
  'shorts',
  'thigh_front',
  'shin_front',
  'arm_guard',
  'head',
  'upper_arm',
  'forearm_punch',
] as const

export const OC_SWAP_PART_IDS = [
  'palm_strike_forearm',
  'grab_forearm',
  'uppercut_forearm',
  'back_guard_arm',
  'extended_kick_shin',
  'heel_axe_kick_shin',
  'head_shout',
  'head_hitstun',
] as const

export const OC_ALL_PART_IDS = [...OC_PART_IDS, ...OC_SWAP_PART_IDS] as const

export type OcPartId = (typeof OC_PART_IDS)[number]
export type OcAnyPartId = (typeof OC_ALL_PART_IDS)[number]

export interface OcPart {
  file: string
  width: number
  height: number
  joints: Record<string, [number, number]>
  swapPart?: boolean
  swapsFor?: string
  bone?: string
  pivot?: [number, number]
  zIndex?: number
}

export interface OcAtlasFrame {
  x: number
  y: number
  w: number
  h: number
}

export interface OcAtlas {
  file: string
  width: number
  height: number
  padding: number
  frames: Record<OcAnyPartId, OcAtlasFrame>
}

export const OC_PARTS = rigManifest.oc.parts as unknown as Record<OcAnyPartId, OcPart>
export const OC_ATLAS = (rigManifest.oc as { atlas?: OcAtlas }).atlas

export interface HairSpring {
  angle: number
  vel: number
}

export interface OcBonePose {
  part: OcAnyPartId
  fromJoint: string
  origin: Joint
  rotation: number
  scale: number
}

export interface OcAssembly {
  scale: number
  bones: OcBonePose[]
  joints: Record<string, Joint>
}

export function createHairSpring(): HairSpring {
  return { angle: 0, vel: 0 }
}

export function stepHairSpring(spring: HairSpring, drive: number, frozen: boolean): void {
  if (frozen) return
  spring.vel += (drive - spring.angle) * 0.18
  spring.vel *= 0.78
  spring.angle += spring.vel
}

export function stanceBias(stance: VisualStance): { lean: number; stanceWidth: number } {
  if (stance === 'tekken_3d') return { lean: 0.04, stanceWidth: 0.86 }
  if (stance === 'anime_airdash') return { lean: 0.1, stanceWidth: 1.08 }
  if (stance === 'tag_chaos') return { lean: 0.08, stanceWidth: 1.04 }
  if (stance === 'mk_martial') return { lean: 0.02, stanceWidth: 0.94 }
  return { lean: 0.03, stanceWidth: 1 }
}

export function cadencePoseT(t: number, cadence: VisualCadence): number {
  if (cadence !== 'stepped_anime') return t
  return Math.round(t * 3) / 3
}

export function partAnchor(part: OcPart, joint: string): Joint {
  const point = part.joints[joint] ?? [0.5, 0.5]
  return { x: point[0] * part.width, y: point[1] * part.height }
}

export function boneLength(partId: OcAnyPartId, fromJoint: string, toJoint: string): number {
  const part = OC_PARTS[partId]
  const from = partAnchor(part, fromJoint)
  const to = partAnchor(part, toJoint)
  return Math.hypot(to.x - from.x, to.y - from.y)
}

export function ocRestHeight(): number {
  const head = OC_PARTS.head
  const headAboveNeck = (head.joints.neck?.[1] ?? 0.95) * head.height
  return (
    boneLength('thigh_front', 'hip', 'knee') +
    boneLength('shin_front', 'knee', 'ankle') +
    boneLength('torso', 'waist', 'neck') +
    headAboveNeck
  )
}

export function ocScaleForPose(pose: FighterPose, targetHeight: number): number {
  const height = Math.abs(pose.lFoot.y - pose.head.y) || 72
  return targetHeight / height
}

export function boneTransform(
  from: Joint,
  to: Joint,
  fromAnchor: Joint,
  toAnchor: Joint,
): { x: number; y: number; rotation: number; scale: number } {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const adx = toAnchor.x - fromAnchor.x
  const ady = toAnchor.y - fromAnchor.y
  const len = Math.hypot(dx, dy) || 1
  const alen = Math.hypot(adx, ady) || 1
  return {
    x: from.x,
    y: from.y,
    rotation: Math.atan2(dy, dx) - Math.atan2(ady, adx),
    scale: len / alen,
  }
}

function angleOf(from: Joint, to: Joint): number {
  return Math.atan2(to.y - from.y, to.x - from.x)
}

function restAngle(partId: OcAnyPartId, fromJoint: string, toJoint: string): number {
  const part = OC_PARTS[partId]
  return angleOf(partAnchor(part, fromJoint), partAnchor(part, toJoint))
}

function rotateOffset(dx: number, dy: number, rotation: number): Joint {
  const c = Math.cos(rotation)
  const s = Math.sin(rotation)
  return { x: dx * c - dy * s, y: dx * s + dy * c }
}

export function childJoint(
  partId: OcAnyPartId,
  fromJoint: string,
  toJoint: string,
  origin: Joint,
  rotation: number,
  scale: number,
): Joint {
  const part = OC_PARTS[partId]
  const from = partAnchor(part, fromJoint)
  const to = partAnchor(part, toJoint)
  const offset = rotateOffset((to.x - from.x) * scale, (to.y - from.y) * scale, rotation)
  return { x: origin.x + offset.x, y: origin.y + offset.y }
}

export function jointOnPart(
  partId: OcAnyPartId,
  fromJoint: string,
  joint: string,
  origin: Joint,
  rotation: number,
  scale: number,
): Joint {
  return childJoint(partId, fromJoint, joint, origin, rotation, scale)
}

function pullToward(child: Joint, parent: Joint, amount: number): Joint {
  const dx = parent.x - child.x
  const dy = parent.y - child.y
  const len = Math.hypot(dx, dy) || 1
  return { x: child.x + (dx / len) * amount, y: child.y + (dy / len) * amount }
}

function alignBone(
  partId: OcAnyPartId,
  fromJoint: string,
  toJoint: string,
  origin: Joint,
  poseFrom: Joint,
  poseTo: Joint,
  scale: number,
): OcBonePose {
  return {
    part: partId,
    fromJoint,
    origin,
    rotation: angleOf(poseFrom, poseTo) - restAngle(partId, fromJoint, toJoint),
    scale,
  }
}

function hipPair(waist: Joint, rotation: number, scale: number): { back: Joint; front: Joint } {
  const a = childJoint('shorts', 'waist', 'hipFront', waist, rotation, scale)
  const b = childJoint('shorts', 'waist', 'hipBack', waist, rotation, scale)
  return a.x <= b.x ? { back: a, front: b } : { back: b, front: a }
}

function shoulderPair(waist: Joint, rotation: number, scale: number): { back: Joint; front: Joint } {
  const a = jointOnPart('torso', 'waist', 'shoulderFront', waist, rotation, scale)
  const b = jointOnPart('torso', 'waist', 'shoulderBack', waist, rotation, scale)
  return a.x <= b.x ? { back: a, front: b } : { back: b, front: a }
}

export function assembleOcRig(
  pose: FighterPose,
  hair: HairSpring,
  ribbon: HairSpring,
  swaps: {
    forearm?: OcAnyPartId
    shin?: OcAnyPartId
    head?: OcAnyPartId
    backArm?: OcAnyPartId
  } = {},
): OcAssembly {
  const poseHeight = Math.abs(pose.lFoot.y - pose.head.y) || 72
  const unit = poseHeight / ocRestHeight()
  const legLen =
    (boneLength('thigh_front', 'hip', 'knee') + boneLength('shin_front', 'knee', 'ankle')) * unit
  const hip: Joint = { x: pose.hip.x, y: -legLen }
  const bones: OcBonePose[] = []
  const joints: Record<string, Joint> = { hip }

  const shortsRot = 0.04
  bones.push({ part: 'shorts', fromJoint: 'waist', origin: hip, rotation: shortsRot, scale: unit })
  const hips = hipPair(hip, shortsRot, unit)
  joints.hipBack = hips.back
  joints.hipFront = hips.front

  const backThigh = alignBone('thigh_back', 'hip', 'knee', hips.back, pose.hip, pose.lKnee, unit)
  bones.push(backThigh)
  const kneeBack = childJoint('thigh_back', 'hip', 'knee', hips.back, backThigh.rotation, unit)
  joints.kneeBack = kneeBack
  const backShinOrigin = pullToward(kneeBack, hips.back, 1.6)
  const backShin = alignBone('shin_back', 'knee', 'ankle', backShinOrigin, pose.lKnee, pose.lFoot, unit)
  bones.push(backShin)
  joints.ankleBack = childJoint('shin_back', 'knee', 'ankle', kneeBack, backShin.rotation, unit)

  const torso = alignBone('torso', 'waist', 'neck', hip, pose.hip, pose.chest, unit)
  bones.push(torso)
  const neck = childJoint('torso', 'waist', 'neck', hip, torso.rotation, unit)
  joints.neck = neck
  const shoulders = shoulderPair(hip, torso.rotation, unit)
  joints.shoulderBack = shoulders.back
  joints.shoulderFront = shoulders.front

  const backArm = swaps.backArm ?? 'arm_guard'
  const guard = alignBone(backArm, 'shoulder', 'wrist', shoulders.back, pose.lShoulder, pose.lHand, unit)
  bones.push(guard)
  joints.guardWrist = childJoint(backArm, 'shoulder', 'wrist', shoulders.back, guard.rotation, unit)

  const frontThigh = alignBone('thigh_front', 'hip', 'knee', hips.front, pose.hip, pose.rKnee, unit)
  bones.push(frontThigh)
  const kneeFront = childJoint('thigh_front', 'hip', 'knee', hips.front, frontThigh.rotation, unit)
  joints.kneeFront = kneeFront
  const frontShinOrigin = pullToward(kneeFront, hips.front, 1.6)
  const shinPart = swaps.shin ?? 'shin_front'
  const frontShin = alignBone(shinPart, 'knee', 'ankle', frontShinOrigin, pose.rKnee, pose.rFoot, unit)
  bones.push(frontShin)
  joints.ankleFront = childJoint(shinPart, 'knee', 'ankle', kneeFront, frontShin.rotation, unit)

  const headPart = swaps.head ?? 'head'
  const headRot = angleOf(pose.chest, pose.head) - -Math.PI / 2
  bones.push({ part: headPart, fromJoint: 'neck', origin: neck, rotation: headRot * 0.35, scale: unit })
  const pony = jointOnPart(headPart, 'neck', 'ponytailAttach', neck, headRot * 0.35, unit)
  const knot = jointOnPart(headPart, 'neck', 'ribbonAttach', neck, headRot * 0.35, unit)
  joints.ponytail = pony
  joints.ribbon = knot
  bones.push({
    part: 'ponytail',
    fromJoint: 'root',
    origin: pony,
    rotation: hair.angle * 0.45,
    scale: unit,
  })
  bones.push({
    part: 'ribbon',
    fromJoint: 'knot',
    origin: knot,
    rotation: ribbon.angle * 0.55,
    scale: unit,
  })

  const upper = alignBone('upper_arm', 'shoulder', 'elbow', shoulders.front, pose.rShoulder, pose.rElbow, unit)
  bones.push(upper)
  const elbow = childJoint('upper_arm', 'shoulder', 'elbow', shoulders.front, upper.rotation, unit)
  joints.elbowFront = elbow
  const forearmOrigin = pullToward(elbow, shoulders.front, 1.2)
  const forearmPart = swaps.forearm ?? 'forearm_punch'
  const forearm = alignBone(forearmPart, 'elbow', 'wrist', forearmOrigin, pose.rElbow, pose.rHand, unit)
  bones.push(forearm)
  joints.wristFront = childJoint(forearmPart, 'elbow', 'wrist', elbow, forearm.rotation, unit)

  const lowest = Math.max(joints.ankleBack.y, joints.ankleFront.y)
  if (pose.lFoot.y >= -0.5 && pose.rFoot.y >= -0.5 && Math.abs(lowest) > 0.4) {
    const dy = -lowest
    for (const bone of bones) bone.origin = { x: bone.origin.x, y: bone.origin.y + dy }
    for (const key of Object.keys(joints)) joints[key] = { x: joints[key].x, y: joints[key].y + dy }
  }

  return { scale: unit, bones, joints }
}
