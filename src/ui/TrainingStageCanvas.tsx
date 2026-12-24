import { useLayoutEffect, useRef } from 'react'
import { findMoveForStep } from '../data/frameParse'
import type { MoveData } from '../data/frameData'
import { classifyPose, contactStrength, defenderPose, facingSign, type PoseId } from '../data/movePose'
import { getLiveHud, subscribeLiveHud } from '../engine/liveHud'
import type { GameId, TrialDef } from '../engine/types'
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

const MAX_PARTICLES = 48

function limb(path: Path2D, x1: number, y1: number, x2: number, y2: number, w: number) {
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy) || 1
  const nx = (-dy / len) * w
  const ny = (dx / len) * w
  path.moveTo(x1 + nx, y1 + ny)
  path.lineTo(x2 + nx * 0.55, y2 + ny * 0.55)
  path.lineTo(x2 - nx * 0.55, y2 - ny * 0.55)
  path.lineTo(x1 - nx, y1 - ny)
  path.closePath()
}

function posePath(pose: PoseId): Path2D {
  const p = new Path2D()
  const crouch = pose.startsWith('crouch')
  const air = pose === 'jump_air' || pose === 'dp_rising_aa'
  const down = pose === 'knockdown'
  const hit = pose === 'hitstun'
  const block = pose === 'blockstun'
  const y = down ? 22 : crouch ? 16 : air ? -18 : 0
  const lean = hit ? -8 : block ? -4 : pose === 'rush_dash_special' ? 8 : 0
  p.moveTo(-11 + lean, -28 + y)
  p.lineTo(10 + lean, -28 + y)
  p.lineTo(13, -4 + y)
  p.lineTo(-12, -4 + y)
  p.closePath()
  if (down) {
    limb(p, -8, 8, -28, 16, 4)
    limb(p, 6, 8, 30, 14, 4)
  } else {
    limb(p, -6, -2 + y, -10, 28 + y, 4.2)
    limb(p, 6, -2 + y, pose === 'crouch_low_sweep' ? 26 : 12, 28 + y, 4.2)
  }
  const armY = crouch ? 2 : -16
  if (pose === 'stand_light' || pose === 'crouch_light') {
    limb(p, 8 + lean, armY + y, 34, armY - 4 + y, 3.2)
    limb(p, -8 + lean, armY + 4 + y, -16, 6 + y, 3)
  } else if (pose === 'stand_medium' || pose === 'crouch_heavy' || pose === 'overhead') {
    limb(p, 8 + lean, armY + y, 40, pose === 'overhead' ? armY - 16 + y : armY - 2 + y, 3.6)
    limb(p, -8 + lean, armY + 4 + y, -18, 8 + y, 3)
  } else if (pose === 'stand_heavy' || pose === 'crouch_low_sweep' || pose === 'rush_dash_special') {
    limb(p, 8 + lean, armY + 2 + y, 44, pose === 'crouch_low_sweep' ? 18 + y : armY + 4 + y, 4)
    limb(p, -8 + lean, armY + 4 + y, -20, 10 + y, 3.2)
  } else if (pose === 'fireball_proj') {
    limb(p, 8, armY + y, 28, armY + 2 + y, 3.4)
    limb(p, -6, armY + 2 + y, 18, armY + 8 + y, 3.2)
  } else if (pose === 'dp_rising_aa') {
    limb(p, 4, armY + y, 16, armY - 28 + y, 3.6)
    limb(p, -8, armY + 4 + y, -14, 4 + y, 3)
  } else if (pose === 'command_grab_throw') {
    limb(p, 8, armY + 2 + y, 30, armY + 6 + y, 3.6)
    limb(p, -8, armY + 2 + y, 26, armY + 12 + y, 3.6)
  } else if (pose === 'jump_air') {
    limb(p, 8, armY + y, 22, armY + 10 + y, 3.2)
    limb(p, -8, armY + y, -20, armY + 8 + y, 3.2)
  } else if (block) {
    limb(p, 6, armY + y, 16, armY - 10 + y, 3.4)
    limb(p, -4, armY + 2 + y, 14, armY - 2 + y, 3.4)
  } else {
    limb(p, 8 + lean, armY + y, 16, 4 + y, 3.2)
    limb(p, -8 + lean, armY + y, -16, 6 + y, 3.2)
  }
  return p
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
  const healthRef = useRef(100)
  const lastStepRef = useRef(0)
  const lastStatusRef = useRef('idle')
  const sparkRef = useRef(0)
  const sparkKindRef = useRef<'hit' | 'block' | 'just' | null>(null)
  const recoilRef = useRef(0)
  const particles = useRef(new Float32Array(MAX_PARTICLES * 6))
  const particleCount = useRef(0)
  const paths = useRef<Map<PoseId, Path2D>>(new Map())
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
        healthRef.current = 100
        sparkKindRef.current = null
        recoilRef.current = 0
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
        if (outcome === 'hit') healthRef.current = Math.max(0, healthRef.current - 8)
        particleCount.current = outcome === 'block' ? 0 : 12
        const facing = facingSign(snap.side)
        for (let i = 0; i < particleCount.current; i += 1) {
          const o = i * 6
          particles.current[o] = 0
          particles.current[o + 1] = 0
          particles.current[o + 2] = facing * (1.2 + (i % 5) * 0.4)
          particles.current[o + 3] = -1.4 + (i % 4) * 0.5
          particles.current[o + 4] = 10
          particles.current[o + 5] = sparkKindRef.current === 'just' ? 1 : 0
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
      const groundY = H * 0.78
      const side = snap?.side ?? 'p1'
      const facing = facingSign(side)
      const attackerX = side === 'p2' ? W * 0.65 : W * 0.35
      const dummyX = W - attackerX

      ctx.fillStyle = '#0B0E14'
      ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = 'rgba(90, 110, 140, 0.28)'
      ctx.lineWidth = 1
      for (let i = 0; i < 8; i += 1) {
        const y = groundY + i * 8
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(W, y)
        ctx.stroke()
      }
      for (let t = 0.5; t <= 2.0; t += 0.5) {
        const x = W * 0.5 + facing * t * 36
        ctx.fillStyle = 'rgba(168, 176, 194, 0.7)'
        ctx.font = '10px sans-serif'
        ctx.fillText(t.toFixed(1), x, groundY + 16)
      }

      const frozen = clock.visualFrozen
      if (!frozen && recoilRef.current > 0) recoilRef.current *= 0.82
      if (!frozen && sparkRef.current > 0) sparkRef.current -= 1

      const stepIndex = snap?.trial.stepIndex ?? 0
      const lastSuccess = snap?.trial.lastSuccessFrame ?? null
      const executing =
        lastSuccess !== null ? Math.max(0, (snap?.trial.status === 'running' ? stepIndex - 1 : stepIndex - 1)) : 0
      const step = view.trial?.steps[Math.min(Math.max(0, executing), (view.trial?.steps.length ?? 1) - 1)]
      const move = (step && findMoveForStep(view.moves, step.notation, step.name)) ?? view.fallbackMove
      const attackerPose: PoseId =
        lastSuccess === null ? (snap?.airborne ? 'jump_air' : 'idle') : move ? classifyPose(move, view.gameId, step) : 'stand_medium'
      const outcome = sparkKindRef.current === 'block' ? 'block' : snap?.trial.coach?.text?.includes('KD') ? 'kd' : 'hit'
      const defender: PoseId =
        sparkRef.current > 0 || recoilRef.current > 1
          ? defenderPose(outcome === 'block' ? 'block' : outcome === 'kd' ? 'kd' : 'hit')
          : 'idle'

      const drawFighter = (x: number, pose: PoseId, fill: string, rim: string, face: number) => {
        ctx.save()
        ctx.translate(x, groundY)
        ctx.scale(face * 1.55, 1.55)
        ctx.fillStyle = 'rgba(0,0,0,0.35)'
        ctx.beginPath()
        ctx.ellipse(0, 4, 22, 6, 0, 0, Math.PI * 2)
        ctx.fill()
        let path = paths.current.get(pose)
        if (!path) {
          path = posePath(pose)
          paths.current.set(pose, path)
        }
        ctx.fillStyle = fill
        ctx.fill(path)
        ctx.strokeStyle = rim
        ctx.lineWidth = 1.4
        ctx.stroke(path)
        const headY = pose === 'knockdown' ? -8 : pose.startsWith('crouch') ? -22 : pose === 'jump_air' || pose === 'dp_rising_aa' ? -52 : -38
        ctx.beginPath()
        ctx.arc(pose === 'hitstun' ? -6 : 0, headY, 8, 0, Math.PI * 2)
        ctx.fillStyle = fill
        ctx.fill()
        ctx.strokeStyle = rim
        ctx.stroke()
        ctx.restore()
      }

      drawFighter(attackerX, attackerPose, '#2A3344', view.accent, facing)
      const dummyShift = facing * recoilRef.current
      drawFighter(dummyX + dummyShift, defender, '#303848', '#9AA6BA', -facing)
      ctx.fillStyle = defender === 'blockstun' ? '#7DD3FC' : defender === 'hitstun' ? '#F59E0B' : '#64748B'
      ctx.beginPath()
      ctx.arc(dummyX + dummyShift, groundY - 58, 3.5, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = '#1F2937'
      ctx.fillRect(dummyX - 28, 12, 56, 6)
      ctx.fillStyle = '#F59E0B'
      ctx.fillRect(dummyX - 28, 12, 56 * (healthRef.current / 100), 6)

      const sparkX = (attackerX + dummyX) / 2
      const sparkY = groundY - 28
      if (sparkKindRef.current === 'hit' && sparkRef.current > 0) {
        const g = ctx.createRadialGradient(sparkX, sparkY, 2, sparkX, sparkY, 22)
        g.addColorStop(0, 'rgba(251, 191, 36, 0.95)')
        g.addColorStop(1, 'rgba(249, 115, 22, 0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(sparkX, sparkY, 22, 0, Math.PI * 2)
        ctx.fill()
      } else if (sparkKindRef.current === 'block' && sparkRef.current > 0) {
        ctx.strokeStyle = '#E0F2FE'
        ctx.fillStyle = 'rgba(125, 211, 252, 0.18)'
        ctx.beginPath()
        for (let i = 0; i < 6; i += 1) {
          const a = (Math.PI / 3) * i - Math.PI / 6
          const x = dummyX + dummyShift + Math.cos(a) * 18
          const y = sparkY + Math.sin(a) * 18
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
          const r = i % 2 === 0 ? 16 : 7
          const x = sparkX + Math.cos(a) * r
          const y = sparkY + Math.sin(a) * r
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = '#67E8F9'
        ctx.beginPath()
        ctx.moveTo(sparkX - 18, sparkY)
        ctx.lineTo(sparkX + 18, sparkY - 6)
        ctx.stroke()
      }

      if (!frozen) {
        for (let i = 0; i < particleCount.current; i += 1) {
          const o = i * 6
          if (particles.current[o + 4] <= 0) continue
          particles.current[o] += particles.current[o + 2]
          particles.current[o + 1] += particles.current[o + 3]
          particles.current[o + 4] -= 1
          ctx.fillStyle = particles.current[o + 5] ? '#67E8F9' : '#FBBF24'
          ctx.fillRect(sparkX + particles.current[o], sparkY + particles.current[o + 1], 2, 2)
        }
      }

      if (move && classifyPose(move, view.gameId, step) === 'fireball_proj' && lastSuccess !== null) {
        const t = clock.meterPlayhead ?? 0
        ctx.fillStyle = '#F97316'
        ctx.beginPath()
        ctx.arc(attackerX + facing * (24 + t * 3), groundY - 30, 6, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const loop = createStageRafLoop({
      draw,
      isIdle: () => {
        const live = getLiveHud()
        const snap = live.snap
        const key = `${snap?.frame ?? 0}:${sparkRef.current}:${recoilRef.current}:${clock.visualFrozen}`
        const idle =
          (!snap || snap.trial.status === 'idle') &&
          sparkRef.current <= 0 &&
          recoilRef.current < 0.4 &&
          particleCount.current === 0
        if (idle && lastDrawKey.current === 'idle') {
          idleFrames.current += 1
          return idleFrames.current > 2
        }
        idleFrames.current = 0
        lastDrawKey.current = idle ? 'idle' : key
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
