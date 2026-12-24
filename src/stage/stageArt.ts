import type { FighterPose } from '../ui/fighterRig'
import {
  bagAnchorOffset,
  juggleRotationDeg,
  mascotPixelScale,
  mascotPivot,
  mascotSprite,
  type MascotState,
} from './dummyMascot'
import {
  assembleOcRig,
  cadencePoseT,
  OC_PARTS,
  partAnchor,
  stanceBias,
  type HairSpring,
  type OcPartId,
} from './ocRig'
import type { VisualCadence, VisualStance } from './moveVisualMapper'
import type { VfxSpriteId } from './vfxSprites'

export interface LoadedArt {
  room: HTMLImageElement | null
  oc: Partial<Record<OcPartId, HTMLImageElement>>
  mascot: Partial<Record<MascotState, HTMLImageElement>>
  vfx: Partial<Record<VfxSpriteId, HTMLImageElement>>
  cutin1: HTMLImageElement | null
  cutin3: HTMLImageElement | null
}

export const TRAINING_ROOM_FLOOR = 0.66

export function drawTrainingRoom(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  width: number,
  height: number,
  groundY: number,
) {
  if (!image) return
  const scale = Math.max(width / image.width, height / image.height)
  const dw = image.width * scale
  const dh = image.height * scale
  const floorInImage = dh * TRAINING_ROOM_FLOOR
  const dx = (width - dw) / 2
  const dy = groundY - floorInImage
  ctx.drawImage(image, dx, dy, dw, dh)
}

export function drawOcRig(
  ctx: CanvasRenderingContext2D,
  art: LoadedArt,
  pose: FighterPose,
  x: number,
  groundY: number,
  facing: number,
  scale: number,
  stance: VisualStance,
  cadence: VisualCadence,
  phaseT: number,
  hair: HairSpring,
  ribbon: HairSpring,
) {
  const bias = stanceBias(stance)
  const t = cadencePoseT(phaseT, cadence)
  const assembly = assembleOcRig(pose, hair, ribbon)
  ctx.save()
  ctx.translate(x, groundY)
  ctx.scale(facing * scale * bias.stanceWidth, scale)
  ctx.rotate(facing * bias.lean * (0.4 + t * 0.2))

  const drawBone = (partId: OcPartId) => {
    const bone = assembly.bones.find((item) => item.part === partId)
    const image = art.oc[partId]
    if (!bone || !image) return
    const part = OC_PARTS[partId]
    const anchor = partAnchor(part, bone.fromJoint)
    ctx.save()
    ctx.translate(bone.origin.x, bone.origin.y)
    ctx.rotate(bone.rotation)
    ctx.scale(bone.scale, bone.scale)
    ctx.drawImage(image, -anchor.x, -anchor.y, part.width, part.height)
    ctx.restore()
  }

  drawBone('ponytail')
  drawBone('thigh_back')
  drawBone('shin_back')
  drawBone('arm_guard')
  drawBone('shorts')
  drawBone('torso')
  drawBone('thigh_front')
  drawBone('shin_front')
  drawBone('head')
  drawBone('ribbon')
  drawBone('upper_arm')
  drawBone('forearm_punch')
  ctx.restore()
}

export function drawHeavyBag(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | undefined,
  state: MascotState,
  x: number,
  groundY: number,
  dummyY: number,
  facing: number,
  scale: number,
  swayDeg: number,
  vy: number,
) {
  if (!image) return
  const sprite = mascotSprite(state)
  const anchor = bagAnchorOffset(state)
  const pivot = mascotPivot(state, dummyY <= 0.01)
  const drawScale = mascotPixelScale(scale)
  ctx.save()
  ctx.translate(x, groundY - dummyY)
  ctx.scale(-facing * drawScale, drawScale)
  if (pivot.mode === 'pendulum') {
    const px = (pivot.x - sprite.anchorBottomCenter[0]) * sprite.width
    const py = (pivot.y - sprite.anchorBottomCenter[1]) * sprite.height
    ctx.translate(px, py)
    ctx.rotate((swayDeg * Math.PI) / 180)
    ctx.translate(-px, -py)
  } else if (pivot.mode === 'center') {
    ctx.rotate((juggleRotationDeg(vy) * Math.PI) / 180)
  }
  ctx.drawImage(image, -anchor.x, -anchor.y, sprite.width, sprite.height)
  ctx.restore()
}

export function drawVfxSprite(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | undefined,
  x: number,
  y: number,
  size: number,
  alpha: number,
) {
  if (!image || alpha <= 0) return
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.globalCompositeOperation = 'lighter'
  ctx.drawImage(image, x - size / 2, y - size / 2, size, size)
  ctx.restore()
}
