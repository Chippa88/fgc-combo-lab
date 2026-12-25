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
  OC_ATLAS,
  OC_PARTS,
  partAnchor,
  stanceBias,
  type HairSpring,
  type OcAnyPartId,
} from './ocRig'
import type { OcSwapSelection } from './ocSwap'
import type { VisualCadence, VisualStance } from './moveVisualMapper'
import type { VfxSpriteId } from './vfxSprites'
import { spriteDrawSize, type OcSpriteId, type SpriteJuice } from './ocSprites'

export interface LoadedArt {
  room: HTMLImageElement | null
  oc: Partial<Record<OcAnyPartId, HTMLImageElement>>
  ocAtlas: HTMLImageElement | null
  sprites: Partial<Record<OcSpriteId, HTMLImageElement>>
  mascot: Partial<Record<MascotState, HTMLImageElement>>
  vfx: Partial<Record<VfxSpriteId, HTMLImageElement>>
  cutin1: HTMLImageElement | null
  cutin3: HTMLImageElement | null
}

export function trainingRoomCoverRect(
  imageWidth: number,
  imageHeight: number,
  width: number,
  height: number,
): { dx: number; dy: number; dw: number; dh: number } {
  const scale = Math.max(width / imageWidth, height / imageHeight)
  const dw = imageWidth * scale
  const dh = imageHeight * scale
  return {
    dx: (width - dw) / 2,
    dy: height - dh,
    dw,
    dh,
  }
}

export function drawTrainingRoom(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  width: number,
  height: number,
  _groundY: number,
) {
  if (!image) return
  const rect = trainingRoomCoverRect(image.width, image.height, width, height)
  ctx.drawImage(image, rect.dx, rect.dy, rect.dw, rect.dh)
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
  swaps?: OcSwapSelection,
) {
  const bias = stanceBias(stance)
  const t = cadencePoseT(phaseT, cadence)
  const assembly = assembleOcRig(pose, hair, ribbon, swaps)
  ctx.save()
  ctx.translate(x, groundY)
  ctx.scale(facing * scale * bias.stanceWidth, scale)
  ctx.rotate(facing * bias.lean * (0.4 + t * 0.2))

  const drawBone = (partId: OcAnyPartId) => {
    const bone = assembly.bones.find((item) => item.part === partId)
    if (!bone) return
    const part = OC_PARTS[partId]
    const anchor = partAnchor(part, bone.fromJoint)
    const frame = OC_ATLAS?.frames[partId]
    ctx.save()
    ctx.translate(bone.origin.x, bone.origin.y)
    ctx.rotate(bone.rotation)
    ctx.scale(bone.scale, bone.scale)
    if (art.ocAtlas && frame) {
      ctx.drawImage(
        art.ocAtlas,
        frame.x,
        frame.y,
        frame.w,
        frame.h,
        -anchor.x,
        -anchor.y,
        part.width,
        part.height,
      )
    } else {
      const image = art.oc[partId]
      if (image) ctx.drawImage(image, -anchor.x, -anchor.y, part.width, part.height)
    }
    ctx.restore()
  }

  const shin = swaps?.shin ?? 'shin_front'
  const head = swaps?.head ?? 'head'
  const forearm = swaps?.forearm ?? 'forearm_punch'
  const backArm = swaps?.backArm ?? 'arm_guard'

  drawBone('ponytail')
  drawBone('thigh_back')
  drawBone('shin_back')
  drawBone(backArm)
  drawBone('shorts')
  drawBone('torso')
  drawBone('thigh_front')
  drawBone(shin)
  drawBone(head)
  drawBone('ribbon')
  drawBone('upper_arm')
  drawBone(forearm)
  ctx.restore()
}

export function drawOcSprite(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | undefined,
  x: number,
  groundY: number,
  facing: number,
  juice: SpriteJuice,
  stageScale: number,
) {
  if (!image) return
  const size = spriteDrawSize(image, stageScale)
  ctx.save()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(x + juice.offsetX + juice.shakeX, groundY - juice.lift)
  ctx.scale(facing, juice.breath)
  ctx.drawImage(image, -size.width / 2, -size.height, size.width, size.height)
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
  if (state === 'idle') {
    // The atlas has a detached link at x=156 and a clipped chain above y=50.
    // Sample just the leather and brass ring, then attach a short chain at the ring.
    ctx.translate(-anchor.x, -anchor.y)
    ctx.drawImage(image, 0, 50, 148, 268, 0, 50, 148, 268)
    for (let i = 0; i < 4; i++) {
      ctx.beginPath()
      ctx.ellipse(113, 54 - i * 12, i % 2 ? 3 : 6, 8, 0, 0, 2 * Math.PI)
      ctx.lineWidth = 5
      ctx.strokeStyle = '#15181f'
      ctx.stroke()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = i % 2 ? '#aeb9c3' : '#77838e'
      ctx.stroke()
    }
  } else {
    ctx.drawImage(image, -anchor.x, -anchor.y, sprite.width, sprite.height)
  }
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
