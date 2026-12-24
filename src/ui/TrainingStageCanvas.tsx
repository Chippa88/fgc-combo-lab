import { useLayoutEffect, useRef, useState } from 'react'
import { findMoveForStep, parseMoveFrames } from '../data/frameParse'
import type { MoveData } from '../data/frameData'
import { classifyPose, defenderPose, facingSign, type PoseId } from '../data/movePose'
import { getLiveHud, subscribeLiveHud } from '../engine/liveHud'
import type { GameId, TrialDef } from '../engine/types'
import { formatMoveVisualDebug, getMoveVisualSpec } from '../stage/moveVisualMapper'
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

  useLayoutEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    wrap.style.display = !enabled || stealth ? 'none' : ''
    if (!enabled || stealth) return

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
      const W = cssW
      const H = cssH
      const shortView = H <= 740
      const groundY = H * (shortView ? 0.60 : 0.54)
      const side = snap?.side ?? 'p1'
      const facing = facingSign(side)
      const attackerX = side === 'p2' ? W * 0.6 : W * 0.4
      const dummyX = side === 'p2' ? W * 0.4 : W * 0.6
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
      drawStageFloor(ctx, W, H, groundY, attackerX, facing)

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
            ? classifyPose(move, view.gameId, step)
            : 'stand_medium'
      const posePlayhead = frozen ? physics.state.posePlayhead : clock.meterPlayhead
      const phase = attackPhase(
        lastSuccess === null ? null : posePlayhead,
        parsed.startupListed,
        parsed.activeCells,
        parsed.recoveryCells,
      )
      const bob = lastSuccess === null ? Math.sin((snap?.frame ?? idleFrames.current) / 14) : 0
      const attackerJoints = sampleFighterPose(attackerPoseId, { phase: phase.phase, t: phase.t, bob })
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

      const scale = shortView
        ? Math.max(1.72, Math.min(2.15, H / 250))
        : Math.max(2.15, Math.min(3.05, H / 188))
      const dummyShift = facing * dummy.x + physics.state.p2ShakeX
      const maxLift = Math.max(18, groundY - (shortView ? 78 : 110))
      const dummyLift = Math.min(dummy.y, maxLift)
      const wind = attackerPoseId === 'rush_dash_special' || attackerPoseId === 'dp_rising_aa' ? -facing * 0.55 : -facing * 0.12
      stepScarf(
        scarfRef.current,
        attackerJoints.head.x - 6,
        attackerJoints.head.y - 2,
        wind,
        frozen,
      )

      drawDropShadow(ctx, attackerX, groundY, snap?.airborne ? 28 : 0, scale)
      drawDropShadow(ctx, dummyX + dummyShift, groundY, dummyLift, scale)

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
      drawActor(attackerX, groundY, attackerJoints, '#2A3548', '#1A2233', view.accent, facing, scarfRef.current)
      drawActor(dummyX + dummyShift, groundY - dummyLift, defenderJoints, '#314056', '#242D3F', '#7DD3FC', -facing)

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
      }

      if (physics.state.hitzoneVisible && physics.state.hitzone) {
        drawHitzoneFlash(
          ctx,
          dummyX + dummyShift,
          groundY,
          dummyLift,
          scale,
          physics.state.hitzone,
          !physics.state.flashesEnabled,
        )
      }

      const sparkX = dummyX + dummyShift - facing * 16
      const sparkY = groundY - dummyLift - 62 * (scale / 2)
      if (physics.state.spark && physics.state.flashesEnabled) {
        drawHitspark(ctx, sparkX, sparkY, physics.state.spark.style, physics.state.spark.remaining, 12)
      }
      if (physics.state.petalCount > 0 && physics.state.flashesEnabled) {
        drawRosePetals(ctx, sparkX, sparkY, physics.state.petalCount)
      }

      if (move && classifyPose(move, view.gameId, step) === 'fireball_proj' && lastSuccess !== null) {
        const t = posePlayhead ?? 0
        ctx.fillStyle = '#F97316'
        ctx.beginPath()
        ctx.arc(attackerX + facing * (28 + t * 3), groundY - 34, 7, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.restore()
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
    wrap.style.display = !enabled || stealth ? 'none' : ''
  }, [enabled, stealth])

  if (!enabled) return null

  return (
    <div
      ref={wrapRef}
      className="training-stage"
      data-testid="training-stage"
      aria-hidden={stealth}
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
