import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { findMoveForStep, parseMoveFrames } from '../data/frameParse'
import type { MoveData } from '../data/frameData'
import { defenderPose, facingSign, poseIdFromSpec, type PoseId } from '../data/movePose'
import { getLiveHud, subscribeLiveHud } from '../engine/liveHud'
import type { GameId, TrialDef } from '../engine/types'
import { formatMoveVisualDebug, getMoveVisualSpec, getVisualProfile } from '../stage/moveVisualMapper'
import { mascotUrl, ocSpriteUrl, trainingRoomUrl, vfxUrl, cutInUrl } from '../stage/assetCatalog'
import { dummyContactY, dummyRenderedHeight, mascotHorizontalReach, mascotScaleMatchingP1, MASCOT_STATES } from '../stage/dummyMascot'
import { OC_SPRITE_IDS, selectOcSprite, spriteJuice, stageFloorY } from '../stage/ocSprites'
import { drawHeavyBag, drawOcSprite, drawTrainingRoom, drawVfxSprite, type LoadedArt } from '../stage/stageArt'
import { eventSprite, slashSpriteForStyle } from '../stage/vfxSprites'
import { VFX_SPRITE_IDS } from '../stage/vfxSprites'
import {
  drawDropShadow,
  drawHitzoneFlash,
  drawHitspark,
  drawRosePetals,
  drawSlashTrail,
  drawStageFloor,
} from '../stage/stageDraw'
import { createStagePhysics, type StagePhysics } from '../stage/stagePhysics'
import { presentationVfx } from '../stage/stageVfx'
import {
  attackPhase,
  createScarf,
  sampleFighterPose,
  stepScarf,
  strikingLimb,
  type FighterPose,
  type VerletNode,
} from './fighterRig'
import { copyStageScalars, createStageClock, type StageClock } from './stageClock'
import { createStageRafLoop } from './stageRaf'

interface Props {
  enabled: boolean
  stealth: boolean
  gameId: GameId
  accent: string
  moves: MoveData[]
  trial: TrialDef | null
  fallbackMove: MoveData | null
}

interface StageView {
  gameId: GameId
  accent: string
  moves: MoveData[]
  trial: TrialDef | null
  fallbackMove: MoveData | null
  stealth: boolean
}

const INK = '#090D16'
const FALLBACK_MOVE: MoveData = {
  id: 'fallback-stand-mp',
  category: 'normal',
  notation: '5MP',
  name: 'Stand MP',
  guard: 'mid',
  startup: null,
  active: null,
  recovery: null,
  total: null,
  onHit: null,
  onBlock: null,
  damage: null,
  cancel: null,
  notes: null,
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function hexToRgb(hex: string): [number, number, number] {
  const raw = hex.replace('#', '')
  const n = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw
  const v = Number.parseInt(n, 16)
  if (!Number.isFinite(v)) return [61, 220, 151]
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255]
}

function taperedLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  w1: number,
  w2: number,
  fill: string,
  rim: string,
) {
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy) || 1
  const nx = -dy / len
  const ny = dx / len
  ctx.beginPath()
  ctx.moveTo(x1 + nx * w1, y1 + ny * w1)
  ctx.lineTo(x2 + nx * w2, y2 + ny * w2)
  ctx.lineTo(x2 - nx * w2, y2 - ny * w2)
  ctx.lineTo(x1 - nx * w1, y1 - ny * w1)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.1
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x1 + nx * w1 * 0.35, y1 + ny * w1 * 0.35)
  ctx.lineTo(x2 + nx * w2 * 0.35, y2 + ny * w2 * 0.35)
  ctx.strokeStyle = rim
  ctx.lineWidth = 1.15
  ctx.stroke()
}

function drawFighterBody(
  ctx: CanvasRenderingContext2D,
  pose: FighterPose,
  fill: string,
  shade: string,
  rim: string,
) {
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  taperedLimb(ctx, pose.hip.x, pose.hip.y, pose.lKnee.x, pose.lKnee.y, 7.2, 5.1, shade, rim)
  taperedLimb(ctx, pose.lKnee.x, pose.lKnee.y, pose.lFoot.x, pose.lFoot.y, 4.8, 3.1, fill, rim)
  taperedLimb(ctx, pose.hip.x, pose.hip.y, pose.rKnee.x, pose.rKnee.y, 7.6, 5.4, fill, rim)
  taperedLimb(ctx, pose.rKnee.x, pose.rKnee.y, pose.rFoot.x, pose.rFoot.y, 5.1, 3.3, fill, rim)

  ctx.beginPath()
  ctx.moveTo(pose.lShoulder.x - 1, pose.lShoulder.y)
  ctx.lineTo(pose.rShoulder.x + 2, pose.rShoulder.y - 1)
  ctx.lineTo(pose.chest.x + 8, pose.chest.y + 8)
  ctx.lineTo(pose.hip.x + 7, pose.hip.y + 2)
  ctx.lineTo(pose.hip.x - 8, pose.hip.y + 2)
  ctx.lineTo(pose.chest.x - 8, pose.chest.y + 7)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.2
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(pose.chest.x + 2, pose.chest.y - 2)
  ctx.lineTo(pose.rShoulder.x, pose.rShoulder.y + 2)
  ctx.strokeStyle = rim
  ctx.lineWidth = 1.3
  ctx.stroke()

  taperedLimb(ctx, pose.lShoulder.x, pose.lShoulder.y, pose.lElbow.x, pose.lElbow.y, 4.8, 3.6, shade, rim)
  taperedLimb(ctx, pose.lElbow.x, pose.lElbow.y, pose.lHand.x, pose.lHand.y, 3.5, 2.6, fill, rim)
  taperedLimb(ctx, pose.rShoulder.x, pose.rShoulder.y, pose.rElbow.x, pose.rElbow.y, 5.1, 3.8, fill, rim)
  taperedLimb(ctx, pose.rElbow.x, pose.rElbow.y, pose.rHand.x, pose.rHand.y, 3.7, 2.8, fill, rim)

  ctx.beginPath()
  ctx.moveTo(pose.chest.x, pose.chest.y - 4)
  ctx.lineTo(pose.head.x, pose.head.y + 8)
  ctx.strokeStyle = INK
  ctx.lineWidth = 3.2
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(pose.head.x - 8, pose.head.y + 3)
  ctx.quadraticCurveTo(pose.head.x - 10, pose.head.y - 8, pose.head.x - 2, pose.head.y - 13)
  ctx.lineTo(pose.head.x + 2, pose.head.y - 16)
  ctx.lineTo(pose.head.x + 4, pose.head.y - 12)
  ctx.quadraticCurveTo(pose.head.x + 12, pose.head.y - 8, pose.head.x + 12, pose.head.y + 1)
  ctx.quadraticCurveTo(pose.head.x + 8, pose.head.y + 9, pose.head.x - 1, pose.head.y + 9)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.1
  ctx.stroke()

  ctx.fillStyle = rim
  ctx.beginPath()
  ctx.ellipse(pose.head.x + 4.2, pose.head.y - 1.2, 2.4, 1.3, -0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#F8FAFC'
  ctx.beginPath()
  ctx.ellipse(pose.head.x + 4.6, pose.head.y - 1.2, 1.1, 0.7, -0.2, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = fill
  ctx.strokeStyle = INK
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.ellipse(pose.rHand.x, pose.rHand.y, 3.1, 2.6, 0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(pose.lHand.x, pose.lHand.y, 2.8, 2.4, -0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(pose.rFoot.x + 2, pose.rFoot.y - 1, 4.2, 2.1, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(pose.lFoot.x - 1, pose.lFoot.y - 1, 3.8, 2, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
}

function drawScarf(ctx: CanvasRenderingContext2D, nodes: VerletNode[], color: string) {
  if (nodes.length < 2) return
  ctx.beginPath()
  ctx.moveTo(nodes[0].x, nodes[0].y)
  for (let i = 1; i < nodes.length; i += 1) ctx.lineTo(nodes[i].x, nodes[i].y)
  ctx.strokeStyle = INK
  ctx.lineWidth = 5.2
  ctx.stroke()
  ctx.strokeStyle = color
  ctx.lineWidth = 3.1
  ctx.stroke()
}

export function TrainingStageCanvas({
  enabled,
  stealth,
  gameId,
  accent,
  moves,
  trial,
  fallbackMove,
}: Props) {
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const viewRef = useRef<StageView>({ gameId, accent, moves, trial, fallbackMove, stealth })
  viewRef.current = { gameId, accent, moves, trial, fallbackMove, stealth }

  const clockRef = useRef<StageClock>(createStageClock())
  const physicsRef = useRef<StagePhysics>(createStagePhysics())
  const lastStepRef = useRef(0)
  const lastStatusRef = useRef('idle')
  const lastGameRef = useRef(gameId)
  const sparkKindRef = useRef<'hit' | 'block' | 'just' | null>(null)
  const lastSpecRef = useRef(getMoveVisualSpec(FALLBACK_MOVE, gameId))
  const scarfRef = useRef(createScarf(5))
  const lastPoseRef = useRef<PoseId>('idle')
  const idleFrames = useRef(0)
  const lastDrawKey = useRef('')
  const artRef = useRef<LoadedArt>({
    room: null,
    oc: {},
    ocAtlas: null,
    sprites: {},
    mascot: {},
    vfx: {},
    cutin1: null,
    cutin3: null,
  })

  useEffect(() => {
    const load = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image()
        img.onload = () => resolve(img)
        img.onerror = () => reject(new Error(src))
        img.src = src
      })
    let cancelled = false
    const run = async () => {
      try {
        const room = await load(trainingRoomUrl())
        const spriteEntries = await Promise.all(
          OC_SPRITE_IDS.map(async (id) => {
            try {
              return [id, await load(ocSpriteUrl(id))] as const
            } catch {
              return [id, null] as const
            }
          }),
        )
        const mascotEntries = await Promise.all(MASCOT_STATES.map(async (id) => [id, await load(mascotUrl(id))] as const))
        const vfxEntries = await Promise.all(VFX_SPRITE_IDS.map(async (id) => [id, await load(vfxUrl(id))] as const))
        const cutin1 = await load(cutInUrl(1))
        const cutin3 = await load(cutInUrl(3))
        if (cancelled) return
        artRef.current = {
          room,
          oc: {},
          ocAtlas: null,
          sprites: Object.fromEntries(spriteEntries.filter((entry) => entry[1])),
          mascot: Object.fromEntries(mascotEntries),
          vfx: Object.fromEntries(vfxEntries),
          cutin1,
          cutin3,
        }
      } catch {
        // Geometric fallback stays available if an asset fails to load.
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [])

  useLayoutEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    wrap.style.display = !enabled ? 'none' : ''
    if (!enabled) return

    const clock = clockRef.current
    const physics = physicsRef.current
    physics.setPresentationFlags({ stealth, reducedMotion: prefersReducedMotion() })

    const copyLive = () => {
      const live = getLiveHud()
      const snap = live.snap
      if (!snap) return
      copyStageScalars(clock, {
        frame: snap.frame,
        trial: {
          stepIndex: snap.trial.stepIndex,
          lastSuccessFrame: snap.trial.lastSuccessFrame,
          status: snap.trial.status,
        },
        hitFlash: snap.hitFlash,
        side: snap.side,
        airborne: snap.airborne,
      })
      const view = viewRef.current
      physics.setPresentationFlags({ stealth: view.stealth, reducedMotion: prefersReducedMotion() })
      if (view.gameId !== lastGameRef.current) {
        physics.reset()
        lastGameRef.current = view.gameId
      }
      if (snap.frame < physics.state.tick) physics.reset()
      physics.catchUpTo(snap.frame)
      physics.notePosePlayhead(clock.meterPlayhead)

      const attemptRestarted =
        snap.trial.status === 'running' && lastStatusRef.current !== 'running'
      const hardReset = snap.trial.status === 'idle' || snap.trial.status === 'fail'
      const dummyBusy =
        physics.state.hitstopRemaining > 0 ||
        !physics.state.dummy.grounded ||
        physics.state.dummy.recoveryRemaining > 0
      if ((hardReset || (attemptRestarted && !dummyBusy)) && lastStatusRef.current !== snap.trial.status) {
        physics.reset()
        physics.catchUpTo(snap.frame)
        sparkKindRef.current = null
      }
      if ((hardReset || attemptRestarted) && lastStatusRef.current !== snap.trial.status) {
        lastStepRef.current = 0
      }

      if (snap.trial.stepIndex > lastStepRef.current && snap.trial.lastSuccessFrame !== null) {
        const step = view.trial?.steps[Math.max(0, snap.trial.stepIndex - 1)]
        const move =
          (step && findMoveForStep(view.moves, step.notation, step.name)) ?? view.fallbackMove ?? FALLBACK_MOVE
        const spec = getMoveVisualSpec(move, view.gameId)
        lastSpecRef.current = spec
        const outcome = snap.hitFlash === 'block' ? 'block' : 'hit'
        const frameClean =
          snap.trial.coach?.kind === 'electric' || snap.lastGrade?.grade === 'perfect'
        physics.onImpact({
          spec,
          outcome,
          facing: facingSign(snap.side),
          frameClean,
          counter: snap.trial.coach?.kind === 'electric',
          wallBounce: spec.archetypeId === 'lunging_rush' || spec.archetypeId === 'heat_drive_burst',
        })
        sparkKindRef.current = frameClean ? 'just' : outcome
        clock.onContact({
          strength: spec.hitstopFrames >= 12 ? 'heavy' : spec.hitstopFrames >= 8 ? 'medium' : 'light',
          outcome,
        })
      }
      lastStepRef.current = snap.trial.stepIndex
      lastStatusRef.current = snap.trial.status
    }

    const unsub = subscribeLiveHud(copyLive)
    copyLive()

    const draw = () => {
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const live = getLiveHud()
      const snap = live.snap
      const view = viewRef.current
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const cssW = wrap.clientWidth || 640
      const cssH = wrap.clientHeight || 220
      if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
        canvas.width = Math.floor(cssW * dpr)
        canvas.height = Math.floor(cssH * dpr)
        canvas.style.width = `${cssW}px`
        canvas.style.height = `${cssH}px`
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      const W = cssW
      const H = cssH
      const shortView = H <= 740
      const hudBottom = wrap.parentElement?.querySelector('.hud-bottom') as HTMLElement | null
      const hudTop = wrap.parentElement?.querySelector('.hud-top') as HTMLElement | null
      const hudLeft = wrap.parentElement?.querySelector('.hud-left') as HTMLElement | null
      const canvasBox = canvas.getBoundingClientRect()
      const hudBox = hudBottom?.getBoundingClientRect()
      const topBox = hudTop?.getBoundingClientRect()
      const leftBox = hudLeft?.getBoundingClientRect()
      const overlayReserve =
        hudBox && hudBottom && getComputedStyle(hudBottom).position !== 'static'
          ? Math.max(0, canvasBox.bottom - hudBox.top + 56)
          : 0
      const topReserve =
        topBox && hudTop && getComputedStyle(hudTop).position !== 'static'
          ? Math.max(0, topBox.bottom - canvasBox.top + 8)
          : 8
      const leftReserve =
        leftBox && hudLeft && getComputedStyle(hudLeft).position !== 'static'
          ? Math.max(0, leftBox.right - canvasBox.left + 12)
          : 0
      const groundY = stageFloorY(H, overlayReserve)
      const side = snap?.side ?? 'p1'
      const facing = facingSign(side)
      const frozen = physics.state.poseFrozen
      const reduced = prefersReducedMotion()
      physics.setPresentationFlags({ stealth: view.stealth, reducedMotion: reduced })

      ctx.save()
      ctx.translate(physics.state.stagePunchX, 0)

      const sky = ctx.createLinearGradient(0, 0, 0, H)
      sky.addColorStop(0, '#101826')
      sky.addColorStop(0.45, '#0C121C')
      sky.addColorStop(1, '#090D14')
      ctx.fillStyle = sky
      ctx.fillRect(-8, -8, W + 16, H + 16)
      if (!view.stealth) drawTrainingRoom(ctx, artRef.current.room, W, H, groundY)

      const stepIndex = snap?.trial.stepIndex ?? 0
      const lastSuccess = snap?.trial.lastSuccessFrame ?? null
      const executing =
        lastSuccess !== null ? Math.max(0, snap?.trial.status === 'running' ? stepIndex - 1 : stepIndex - 1) : 0
      const step = view.trial?.steps[Math.min(Math.max(0, executing), (view.trial?.steps.length ?? 1) - 1)]
      const move = (step && findMoveForStep(view.moves, step.notation, step.name)) ?? view.fallbackMove
      const parsed = parseMoveFrames(move, view.gameId)
      const attackerPoseId: PoseId =
        lastSuccess === null
          ? snap?.airborne
            ? 'jump_air'
            : snap?.dir === 1 || snap?.dir === 2 || snap?.dir === 3
              ? 'crouch_idle'
              : 'idle'
          : move
            ? poseIdFromSpec(getMoveVisualSpec(move, view.gameId))
            : 'stand_medium'
      const posePlayhead = frozen ? physics.state.posePlayhead : clock.meterPlayhead
      const phase = attackPhase(
        lastSuccess === null ? null : posePlayhead,
        parsed.startupListed,
        parsed.activeCells,
        parsed.recoveryCells,
      )
      const profile = getVisualProfile(view.gameId)
      const poseT = profile.cadence === 'stepped_anime' ? Math.round(phase.t * 3) / 3 : phase.t
      const bob = lastSuccess === null ? Math.sin((snap?.frame ?? idleFrames.current) / 14) : 0
      const attackerJoints = sampleFighterPose(attackerPoseId, { phase: phase.phase, t: poseT, bob })
      const dummy = physics.state.dummy
      const outcome =
        sparkKindRef.current === 'block'
          ? 'block'
          : dummy.knockdown || snap?.trial.coach?.text?.includes('KD')
            ? 'kd'
            : 'hit'
      const defenderId: PoseId =
        dummy.knockdown
          ? 'knockdown'
          : physics.state.hitstopRemaining > 0 || !dummy.grounded || dummy.recoveryRemaining > 0
            ? defenderPose(outcome === 'block' ? 'block' : outcome === 'kd' ? 'kd' : 'hit')
            : 'idle'
      const defenderJoints = sampleFighterPose(defenderId, {
        phase: defenderId === 'idle' ? 'idle' : 'active',
        t: 1,
        bob: defenderId === 'idle' ? Math.sin(((snap?.frame ?? 0) + 8) / 16) : 0,
      })

      if (attackerPoseId !== lastPoseRef.current) {
        lastPoseRef.current = attackerPoseId
      }

      const rawScale = shortView
        ? Math.max(1.72, Math.min(2.15, H / 250))
        : Math.max(2.15, Math.min(3.05, H / 188))
      const scale = Math.min(rawScale, Math.max(1.15, (groundY - 10) / 86))
      const fitHeight = Math.max(72, groundY - topReserve - 6)
      const narrow = W < 560
      const cameraScale = narrow ? 0.76 : 1
      let spriteScale = Math.max(0.42, Math.min(scale, fitHeight / 168, (groundY - 12) / 168) * cameraScale)
      const pairWidth = dummyRenderedHeight(spriteScale) * (212 / 329 + 175 / 318) + 18
      if (pairWidth > W - 10) {
        spriteScale = Math.max(0.42, spriteScale * ((W - 10) / pairWidth))
      }
      const dummyScale = mascotScaleMatchingP1(spriteScale)
      const dummyHeight = dummyRenderedHeight(spriteScale)
      const halfBody = Math.max(56, dummyHeight * 0.38)
      const p1Half = dummyHeight * (212 / 329) * 0.52
      const p2Half = dummyHeight * (175 / 318) * 0.52
      const p1Home = narrow
        ? Math.max(p1Half + 42, W * 0.32)
        : Math.max(W * 0.34, leftReserve + halfBody)
      const p2Home = narrow
        ? Math.min(W - p2Half - 16, W * 0.74)
        : Math.min(W * 0.68, W - halfBody - 10)
      const attackerX = side === 'p2' ? p2Home : p1Home
      const dummyX = side === 'p2' ? p1Home : p2Home
      drawStageFloor(ctx, W, H, groundY, attackerX, facing)
      const dummyShift = facing * dummy.x + physics.state.p2ShakeX
      const dummyReach = mascotHorizontalReach(physics.state.mascotState, dummyHeight)
      const dummyDrawX = Math.min(W - dummyReach - 2, Math.max(dummyReach + 2, dummyX + dummyShift))
      const maxLift = Math.max(12, groundY - dummyHeight - 8)
      const dummyLift = Math.min(dummy.y, maxLift)
      const wind = attackerPoseId === 'rush_dash_special' || attackerPoseId === 'dp_rising_aa' ? -facing * 0.55 : -facing * 0.12
      stepScarf(
        scarfRef.current,
        attackerJoints.head.x - 6,
        attackerJoints.head.y - 2,
        wind,
        frozen,
      )

      const visual = move ? getMoveVisualSpec(move, view.gameId) : null
      const blocking = snap?.hitFlash === 'block' || attackerPoseId === 'blockstun'
      const ocSprite = selectOcSprite({
        poseId: attackerPoseId,
        archetypeId: lastSuccess === null ? null : visual?.archetypeId ?? null,
        superFinisher: lastSuccess === null ? null : visual?.superFinisherArchetype ?? null,
        airborne: Boolean(snap?.airborne) || attackerPoseId === 'jump_air',
        blocking,
        crouching: attackerPoseId === 'crouch_idle' || attackerPoseId === 'crouch_light' || attackerPoseId === 'crouch_heavy' || attackerPoseId === 'crouch_low_sweep',
        walkingForward: lastSuccess === null && (snap?.dir === 6 || snap?.dir === 9),
        walkingBack: lastSuccess === null && (snap?.dir === 4 || snap?.dir === 7),
        hitstun: attackerPoseId === 'hitstun' || snap?.trial.status === 'fail',
      })
      const juice = spriteJuice({
        sprite: ocSprite,
        frame: snap?.frame ?? idleFrames.current,
        phase: phase.phase,
        facing,
        hitstop: physics.state.hitstopRemaining > 0 || frozen,
        reducedMotion: reduced,
      })

      drawDropShadow(ctx, attackerX + juice.offsetX, groundY, juice.airborne ? juice.lift : 0, spriteScale * 1.15)
      drawDropShadow(ctx, dummyDrawX, groundY, dummyLift, dummyScale * 1.2)

      const drawActor = (
        x: number,
        y: number,
        joints: FighterPose,
        fill: string,
        shade: string,
        rim: string,
        face: number,
        scarf?: VerletNode[],
      ) => {
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(face * scale, scale)
        if (scarf) drawScarf(ctx, scarf, rim)
        drawFighterBody(ctx, joints, fill, shade, rim)
        ctx.restore()
      }

      const [ar, ag, ab] = hexToRgb(view.accent)
      const artReady = Boolean(artRef.current.sprites.idle_stance && artRef.current.mascot.idle)
      if (!view.stealth && artReady) {
        drawOcSprite(
          ctx,
          artRef.current.sprites[ocSprite] ?? artRef.current.sprites.idle_stance,
          attackerX,
          groundY,
          facing,
          juice,
          spriteScale,
        )
        drawHeavyBag(
          ctx,
          artRef.current.mascot[physics.state.mascotState],
          physics.state.mascotState,
          dummyDrawX,
          groundY,
          dummyLift,
          facing,
          dummyScale,
          physics.state.mascotSwayDeg,
          dummy.vy,
        )
      } else {
        drawActor(attackerX, groundY, attackerJoints, '#2A3548', '#1A2233', view.accent, facing, scarfRef.current)
        drawActor(dummyDrawX, groundY - dummyLift, defenderJoints, '#314056', '#242D3F', '#7DD3FC', -facing)
      }

      const spec = lastSpecRef.current
      const vfx = presentationVfx(spec, {
        stealth: view.stealth,
        reducedMotion: reduced,
        frameClean: sparkKindRef.current === 'just',
      })

      if ((phase.phase === 'active' || physics.state.spark) && lastSuccess !== null && vfx.slashTrailsEnabled) {
        const limb = strikingLimb(attackerPoseId)
        const origin = limb === 'foot' ? attackerJoints.rKnee : attackerJoints.rElbow
        ctx.save()
        ctx.translate(attackerX, groundY)
        ctx.scale(facing * scale, scale)
        ctx.translate(origin.x, origin.y)
        drawSlashTrail(ctx, `rgba(${ar}, ${ag}, ${ab}, 0.55)`, vfx.style)
        ctx.restore()
        const slashId = slashSpriteForStyle(vfx.style)
        drawVfxSprite(ctx, artRef.current.vfx[slashId], attackerX + facing * 46, groundY - 52, 72, 0.85)
      }

      if (physics.state.hitzoneVisible && physics.state.hitzone) {
        drawHitzoneFlash(
          ctx,
          dummyDrawX,
          groundY,
          dummyLift,
          dummyHeight,
          physics.state.hitzone,
          !physics.state.flashesEnabled,
        )
      }

      const sparkX = dummyDrawX - facing * 16
      const sparkY = dummyContactY(groundY, dummyLift, dummyHeight, physics.state.hitzone)
      if (physics.state.spark && physics.state.flashesEnabled) {
        drawHitspark(ctx, sparkX, sparkY, physics.state.spark.style, physics.state.spark.remaining, 12)
        const hitId =
          sparkKindRef.current === 'block'
            ? eventSprite('block', profile)
            : sparkKindRef.current === 'just'
              ? eventSprite('perfect', profile)
              : eventSprite('hit', profile)
        drawVfxSprite(ctx, artRef.current.vfx[hitId], sparkX, sparkY, Math.max(86, dummyHeight * 0.42), 0.92)
      }
      if (physics.state.petalCount > 0 && physics.state.flashesEnabled) {
        drawRosePetals(ctx, sparkX, sparkY, physics.state.petalCount)
        drawVfxSprite(ctx, artRef.current.vfx.petals_perfect, sparkX, sparkY - 8, 96, 0.9)
      }
      if (physics.state.dummy.grounded && physics.state.dummy.recoveryRemaining > 10 && physics.state.flashesEnabled) {
        drawVfxSprite(ctx, artRef.current.vfx.dust_puff, dummyDrawX, groundY - 8, Math.max(70, dummyHeight * 0.32), 0.7)
      }
      if (physics.state.lastOutcome === 'whiff' && physics.state.flashesEnabled) {
        drawVfxSprite(ctx, artRef.current.vfx.dust_puff, attackerX + facing * 28, groundY - 8, 64, 0.65)
      }
      if (spec.superFinisherArchetype && physics.state.spark && physics.state.flashesEnabled) {
        drawVfxSprite(ctx, artRef.current.vfx.aura_crimson, attackerX, groundY - 48 * scale * 0.45, 110, 0.7)
      }

      if (move && poseIdFromSpec(getMoveVisualSpec(move, view.gameId)) === 'fireball_proj' && lastSuccess !== null) {
        const t = posePlayhead ?? 0
        ctx.fillStyle = '#F97316'
        ctx.beginPath()
        ctx.arc(attackerX + facing * (28 + t * 3), groundY - 34, 7, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.restore()
      canvas.dataset.mascotState = physics.state.mascotState
      canvas.dataset.dummyY = dummy.y.toFixed(2)
      canvas.dataset.dummyGrounded = dummy.grounded ? '1' : '0'
      canvas.dataset.mascotSway = physics.state.mascotSwayDeg.toFixed(2)
      canvas.dataset.ocSprite = ocSprite
      canvas.dataset.floorY = groundY.toFixed(1)
    }

    const loop = createStageRafLoop({
      draw,
      isIdle: () => {
        const live = getLiveHud()
        const snap = live.snap
        const key = `${snap?.frame ?? 0}:${physics.state.hitstopRemaining}:${physics.state.dummy.y}:${physics.state.spark?.remaining ?? 0}:${physics.state.poseFrozen}:${physics.state.petalCount}`
        const idle =
          (!snap || snap.trial.status === 'idle') &&
          physics.state.hitstopRemaining <= 0 &&
          physics.state.dummy.grounded &&
          !physics.state.spark &&
          physics.state.petalCount <= 0
        if (idle && lastDrawKey.current === key) {
          idleFrames.current += 1
          return false
        }
        idleFrames.current = 0
        lastDrawKey.current = key
        return false
      },
    })
    loop.start()
    draw()

    return () => {
      unsub()
      loop.stop()
    }
  }, [enabled, stealth])

  useLayoutEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    wrap.style.display = !enabled ? 'none' : ''
  }, [enabled, stealth])

  if (!enabled) return null

  return (
    <div
      ref={wrapRef}
      className="training-stage"
      data-testid="training-stage"
      aria-hidden={!enabled}
    >
      <canvas ref={canvasRef} data-testid="training-stage-canvas" />
    </div>
  )
}

export function MoveVisualDebugPill({
  move,
  gameId,
  stealth,
  enabled,
}: {
  move: MoveData | null
  gameId: GameId
  stealth: boolean
  enabled: boolean
}) {
  const [debugOpen, setDebugOpen] = useState(true)
  if (!move || stealth || !enabled) return null
  const spec = getMoveVisualSpec(move, gameId)
  return (
    <div className="move-visual-debug" data-testid="move-visual-debug">
      <button
        type="button"
        className="move-visual-debug-toggle"
        data-testid="move-visual-debug-toggle"
        onClick={() => setDebugOpen((open) => !open)}
      >
        {debugOpen ? 'Hide archetype' : 'Show archetype'}
      </button>
      {debugOpen && (
        <p className="move-visual-debug-pill" data-testid="move-visual-debug-pill">
          {formatMoveVisualDebug(spec)}
        </p>
      )}
    </div>
  )
}
