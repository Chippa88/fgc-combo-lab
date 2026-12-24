import { useLayoutEffect, useRef, useState } from 'react'
import { findMoveForStep, parseMoveFrames } from '../data/frameParse'
import type { MoveData } from '../data/frameData'
import { classifyPose, contactStrength, defenderPose, facingSign, type PoseId } from '../data/movePose'
import { getLiveHud, subscribeLiveHud } from '../engine/liveHud'
import type { GameId, TrialDef } from '../engine/types'
import { formatMoveVisualDebug, getMoveVisualSpec } from '../stage/moveVisualMapper'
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

const MAX_PARTICLES = 64
const INK = '#090D16'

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
  const lastStepRef = useRef(0)
  const lastStatusRef = useRef('idle')
  const sparkRef = useRef(0)
  const sparkKindRef = useRef<'hit' | 'block' | 'just' | null>(null)
  const recoilRef = useRef(0)
  const shakeRef = useRef(0)
  const smearRef = useRef(0)
  const dustRef = useRef(0)
  const speedRef = useRef(0)
  const particles = useRef(new Float32Array(MAX_PARTICLES * 6))
  const particleCount = useRef(0)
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
      if (snap.trial.status === 'running' && lastStatusRef.current !== 'running') {
        sparkKindRef.current = null
        recoilRef.current = 0
        shakeRef.current = 0
      }
      if (snap.trial.stepIndex > lastStepRef.current && snap.trial.lastSuccessFrame !== null) {
        const step = view.trial?.steps[Math.max(0, snap.trial.stepIndex - 1)]
        const move =
          (step && findMoveForStep(view.moves, step.notation, step.name)) ?? view.fallbackMove
        const pose = move ? classifyPose(move, view.gameId, step) : 'stand_medium'
        const outcome = snap.hitFlash === 'block' ? 'block' : 'hit'
        clock.onContact({ strength: contactStrength(pose), outcome })
        sparkKindRef.current = snap.trial.coach?.kind === 'electric' ? 'just' : outcome
        sparkRef.current = sparkKindRef.current === 'just' ? 8 : 10
        recoilRef.current = outcome === 'block' ? 10 : 14
        smearRef.current = 8
        dustRef.current = 10
        if (contactStrength(pose) === 'heavy' || pose === 'super_flash') shakeRef.current = 6
        if (pose === 'super_flash') speedRef.current = 10
        particleCount.current = outcome === 'block' ? 6 : 14
        const facing = facingSign(snap.side)
        for (let i = 0; i < particleCount.current; i += 1) {
          const o = i * 6
          particles.current[o] = 0
          particles.current[o + 1] = 0
          particles.current[o + 2] = facing * (1.2 + (i % 5) * 0.4)
          particles.current[o + 3] = -1.4 + (i % 4) * 0.5
          particles.current[o + 4] = 10
          particles.current[o + 5] = sparkKindRef.current === 'just' ? 1 : outcome === 'block' ? 2 : 0
        }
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
      const frozen = clock.visualFrozen

      const shake = shakeRef.current
      const shakeX = shake > 0 ? ((shake % 2 === 0 ? 1 : -1) * Math.min(4, shake * 0.7)) : 0
      const shakeY = shake > 0 ? ((shake % 3 === 0 ? -1 : 1) * Math.min(3, shake * 0.45)) : 0
      ctx.save()
      ctx.translate(shakeX, shakeY)

      const sky = ctx.createLinearGradient(0, 0, 0, H)
      sky.addColorStop(0, '#101826')
      sky.addColorStop(0.45, '#0C121C')
      sky.addColorStop(1, '#090D14')
      ctx.fillStyle = sky
      ctx.fillRect(-8, -8, W + 16, H + 16)
      ctx.fillStyle = 'rgba(61, 220, 151, 0.05)'
      ctx.fillRect(0, groundY - 2, W, 3)

      const vanishX = W * 0.5
      const vanishY = groundY - Math.max(36, H * 0.16)
      ctx.strokeStyle = 'rgba(90, 110, 140, 0.22)'
      ctx.lineWidth = 1
      for (let i = -8; i <= 8; i += 1) {
        ctx.beginPath()
        ctx.moveTo(vanishX, vanishY)
        ctx.lineTo(vanishX + i * (W / 8), H)
        ctx.stroke()
      }
      for (let i = 0; i < 6; i += 1) {
        const y = groundY + i * ((H - groundY) / 5)
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(W, y)
        ctx.stroke()
      }
      const bodyPx = Math.max(42, W * 0.05)
      ctx.fillStyle = 'rgba(168, 176, 194, 0.78)'
      ctx.font = '11px sans-serif'
      for (const t of [0.5, 1, 1.5, 2]) {
        const x = attackerX + facing * t * bodyPx
        ctx.fillRect(x, groundY + 2, 1, 5)
        ctx.fillText(t.toFixed(1), x - 8, Math.min(H - 3, groundY + 14))
      }

      if (!frozen && recoilRef.current > 0) recoilRef.current *= 0.82
      if (!frozen && sparkRef.current > 0) sparkRef.current -= 1
      if (!frozen && shakeRef.current > 0) shakeRef.current -= 1
      if (!frozen && smearRef.current > 0) smearRef.current -= 1
      if (!frozen && dustRef.current > 0) dustRef.current -= 1
      if (!frozen && speedRef.current > 0) speedRef.current -= 1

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
      const phase = attackPhase(
        lastSuccess === null ? null : clock.meterPlayhead,
        parsed.startupListed,
        parsed.activeCells,
        parsed.recoveryCells,
      )
      const bob = lastSuccess === null ? Math.sin((snap?.frame ?? idleFrames.current) / 14) : 0
      const attackerJoints = sampleFighterPose(attackerPoseId, { phase: phase.phase, t: phase.t, bob })
      const outcome = sparkKindRef.current === 'block' ? 'block' : snap?.trial.coach?.text?.includes('KD') ? 'kd' : 'hit'
      const defenderId: PoseId =
        sparkRef.current > 0 || recoilRef.current > 1
          ? defenderPose(outcome === 'block' ? 'block' : outcome === 'kd' ? 'kd' : 'hit')
          : 'idle'
      const defenderJoints = sampleFighterPose(defenderId, {
        phase: defenderId === 'idle' ? 'idle' : 'active',
        t: 1,
        bob: defenderId === 'idle' ? Math.sin(((snap?.frame ?? 0) + 8) / 16) : 0,
      })

      if (attackerPoseId !== lastPoseRef.current) {
        if (
          attackerPoseId.startsWith('crouch') ||
          attackerPoseId === 'jump_air' ||
          attackerPoseId === 'rush_dash_special' ||
          lastPoseRef.current === 'jump_air'
        ) {
          dustRef.current = 8
        }
        lastPoseRef.current = attackerPoseId
      }

      const scale = shortView
        ? Math.max(1.72, Math.min(2.15, H / 250))
        : Math.max(2.15, Math.min(3.05, H / 188))
      const dummyShift = facing * recoilRef.current * 0.45
      const wind = attackerPoseId === 'rush_dash_special' || attackerPoseId === 'dp_rising_aa' ? -facing * 0.55 : -facing * 0.12
      stepScarf(
        scarfRef.current,
        attackerJoints.head.x - 6,
        attackerJoints.head.y - 2,
        wind,
        frozen,
      )

      const drawShadow = (x: number) => {
        ctx.fillStyle = 'rgba(0,0,0,0.38)'
        ctx.beginPath()
        ctx.ellipse(x, groundY + 4, 28 * (scale / 2), 6, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      drawShadow(attackerX)
      drawShadow(dummyX + dummyShift)

      const drawActor = (
        x: number,
        joints: FighterPose,
        fill: string,
        shade: string,
        rim: string,
        face: number,
        scarf?: VerletNode[],
      ) => {
        ctx.save()
        ctx.translate(x, groundY)
        ctx.scale(face * scale, scale)
        if (scarf) drawScarf(ctx, scarf, rim)
        drawFighterBody(ctx, joints, fill, shade, rim)
        ctx.restore()
      }

      const [ar, ag, ab] = hexToRgb(view.accent)
      drawActor(attackerX, attackerJoints, '#2A3548', '#1A2233', view.accent, facing, scarfRef.current)
      drawActor(dummyX + dummyShift, defenderJoints, '#314056', '#242D3F', '#7DD3FC', -facing)

      if ((phase.phase === 'active' || smearRef.current > 0) && lastSuccess !== null) {
        const limb = strikingLimb(attackerPoseId)
        const tip = limb === 'foot' ? attackerJoints.rFoot : attackerJoints.rHand
        const origin = limb === 'foot' ? attackerJoints.rKnee : attackerJoints.rElbow
        ctx.save()
        ctx.translate(attackerX, groundY)
        ctx.scale(facing * scale, scale)
        ctx.beginPath()
        ctx.arc(origin.x, origin.y, Math.hypot(tip.x - origin.x, tip.y - origin.y), -0.9, 0.55)
        ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.55)`
        ctx.lineWidth = 3.4
        ctx.stroke()
        ctx.strokeStyle = 'rgba(255,255,255,0.28)'
        ctx.lineWidth = 1.2
        ctx.stroke()
        ctx.restore()
      }

      if (dustRef.current > 0) {
        ctx.fillStyle = `rgba(214, 220, 232, ${0.08 + dustRef.current * 0.03})`
        for (let i = 0; i < 5; i += 1) {
          ctx.beginPath()
          ctx.ellipse(attackerX - facing * (8 + i * 5), groundY - 2 - (8 - dustRef.current) * 0.4, 5 + i, 2.2, 0, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      const sparkX = dummyX + dummyShift - facing * 16
      const sparkY = groundY - 62 * (scale / 2)
      if (sparkKindRef.current === 'hit' && sparkRef.current > 0) {
        const g = ctx.createRadialGradient(sparkX, sparkY, 2, sparkX, sparkY, 26)
        g.addColorStop(0, 'rgba(251, 191, 36, 0.95)')
        g.addColorStop(1, 'rgba(249, 115, 22, 0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(sparkX, sparkY, 26, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#FDBA74'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(sparkX - 16, sparkY + 8)
        ctx.quadraticCurveTo(sparkX, sparkY - 10, sparkX + 18, sparkY + 4)
        ctx.stroke()
      } else if (sparkKindRef.current === 'block' && sparkRef.current > 0) {
        ctx.strokeStyle = '#E0F2FE'
        ctx.fillStyle = 'rgba(125, 211, 252, 0.2)'
        ctx.beginPath()
        for (let i = 0; i < 6; i += 1) {
          const a = (Math.PI / 3) * i - Math.PI / 6
          const x = dummyX + dummyShift + Math.cos(a) * 20
          const y = sparkY + Math.sin(a) * 20
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
      } else if (sparkKindRef.current === 'just' && sparkRef.current > 0) {
        ctx.fillStyle = sparkRef.current > 6 ? '#FFFFFF' : '#22D3EE'
        ctx.beginPath()
        for (let i = 0; i < 8; i += 1) {
          const a = (Math.PI / 4) * i
          const r = i % 2 === 0 ? 18 : 8
          const x = sparkX + Math.cos(a) * r
          const y = sparkY + Math.sin(a) * r
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = '#67E8F9'
        ctx.beginPath()
        ctx.moveTo(sparkX - 20, sparkY)
        ctx.lineTo(sparkX + 18, sparkY - 8)
        ctx.moveTo(sparkX - 10, sparkY + 12)
        ctx.lineTo(sparkX + 14, sparkY + 4)
        ctx.stroke()
      }

      if (!frozen) {
        for (let i = 0; i < particleCount.current; i += 1) {
          const o = i * 6
          if (particles.current[o + 4] <= 0) continue
          particles.current[o] += particles.current[o + 2]
          particles.current[o + 1] += particles.current[o + 3]
          particles.current[o + 4] -= 1
          ctx.fillStyle =
            particles.current[o + 5] === 1 ? '#67E8F9' : particles.current[o + 5] === 2 ? '#BAE6FD' : '#FBBF24'
          ctx.fillRect(sparkX + particles.current[o], sparkY + particles.current[o + 1], 2, 2)
        }
      }

      if (speedRef.current > 0) {
        ctx.strokeStyle = `rgba(255,255,255,${0.08 + speedRef.current * 0.03})`
        ctx.lineWidth = 1
        for (let i = 0; i < 18; i += 1) {
          const a = (Math.PI * 2 * i) / 18
          ctx.beginPath()
          ctx.moveTo(W * 0.5 + Math.cos(a) * 40, H * 0.42 + Math.sin(a) * 24)
          ctx.lineTo(W * 0.5 + Math.cos(a) * (W * 0.48), H * 0.42 + Math.sin(a) * (H * 0.4))
          ctx.stroke()
        }
      }

      if (move && classifyPose(move, view.gameId, step) === 'fireball_proj' && lastSuccess !== null) {
        const t = clock.meterPlayhead ?? 0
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
        const key = `${snap?.frame ?? 0}:${sparkRef.current}:${recoilRef.current}:${clock.visualFrozen}:${shakeRef.current}`
        const idle =
          (!snap || snap.trial.status === 'idle') &&
          sparkRef.current <= 0 &&
          recoilRef.current < 0.4 &&
          shakeRef.current <= 0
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
