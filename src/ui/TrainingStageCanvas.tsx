import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { findMoveForStep } from '../data/frameParse'
import type { MoveData } from '../data/frameData'
import { facingSign, poseIdFromSpec, type PoseId } from '../data/movePose'
import { getLiveHud, subscribeLiveHud } from '../engine/liveHud'
import type { GameId, TrialDef } from '../engine/types'
import { formatMoveVisualDebug, getMoveVisualSpec } from '../stage/moveVisualMapper'
import {
  R1_FIGHTER_POSES,
  R1_PARTNER_STATES,
  R1_PLACEMENT,
  actorDrawRect,
  fitStagePlate,
  mapFighterPose,
  mapPartnerState,
  r1AssetUrl,
  resolvePoseImage,
  type R1FighterPose,
  type R1PartnerState,
} from '../stage/r1Pack'
import { copyStageScalars, createStageClock, type StageClock } from './stageClock'
import { createStageRafLoop } from './stageRaf'
import { stageRasterForPreset, type GraphicsPreset } from '../storage/graphics'

interface Props {
  enabled: boolean
  stealth: boolean
  gameId: GameId
  accent: string
  moves: MoveData[]
  trial: TrialDef | null
  fallbackMove: MoveData | null
  graphicsPreset?: GraphicsPreset
  reducedMotion?: boolean
}

interface StageView {
  gameId: GameId
  accent: string
  moves: MoveData[]
  trial: TrialDef | null
  fallbackMove: MoveData | null
  stealth: boolean
  graphicsPreset: GraphicsPreset
  reducedMotion: boolean
}

interface R1Art {
  plate: HTMLImageElement | null
  fighter: Partial<Record<R1FighterPose, HTMLImageElement>>
  partner: Partial<Record<R1PartnerState, HTMLImageElement>>
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(src))
    img.src = src
  })
}

function drawActor(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  poseId: R1FighterPose | R1PartnerState,
  stageX: number,
  stageY: number,
  stageScale: number,
  facing: 1 | -1,
) {
  const pose = R1_PLACEMENT.poses[poseId]
  const rect = actorDrawRect(pose, stageX, stageY, stageScale, facing)
  ctx.save()
  ctx.fillStyle = 'rgba(8, 15, 28, 0.38)'
  ctx.beginPath()
  ctx.ellipse(stageX, stageY + 4 * stageScale, 46 * stageScale, 10 * stageScale, 0, 0, Math.PI * 2)
  ctx.fill()
  if (image) {
    if (rect.mirror) {
      ctx.translate(rect.x + rect.width, rect.y)
      ctx.scale(-1, 1)
      ctx.drawImage(image, 0, 0, rect.width, rect.height)
    } else {
      ctx.drawImage(image, rect.x, rect.y, rect.width, rect.height)
    }
  } else {
    ctx.fillStyle = '#2A3548'
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height)
  }
  ctx.restore()
}

export function TrainingStageCanvas({
  enabled,
  stealth,
  gameId,
  accent: _accent,
  moves,
  trial,
  fallbackMove,
  graphicsPreset = 'standard',
  reducedMotion = false,
}: Props) {
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const viewRef = useRef<StageView>({
    gameId,
    accent: _accent,
    moves,
    trial,
    fallbackMove,
    stealth,
    graphicsPreset,
    reducedMotion,
  })
  viewRef.current = {
    gameId,
    accent: _accent,
    moves,
    trial,
    fallbackMove,
    stealth,
    graphicsPreset,
    reducedMotion,
  }

  const clockRef = useRef<StageClock>(createStageClock())
  const lastStepRef = useRef(0)
  const lastStatusRef = useRef('idle')
  const lastDrawKey = useRef('')
  const artRef = useRef<R1Art>({ plate: null, fighter: {}, partner: {} })
  const plateCache = useRef<HTMLCanvasElement | null>(null)
  const reactingUntil = useRef(0)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      const plate = await loadImage(r1AssetUrl(R1_PLACEMENT.camera.plate)).catch(() => null)
      const fighterEntries = await Promise.all(
        R1_FIGHTER_POSES.map(async (id) => {
          try {
            return [id, await loadImage(r1AssetUrl(R1_PLACEMENT.poses[id].path))] as const
          } catch {
            return [id, null] as const
          }
        }),
      )
      const partnerEntries = await Promise.all(
        R1_PARTNER_STATES.map(async (id) => {
          try {
            return [id, await loadImage(r1AssetUrl(R1_PLACEMENT.poses[id].path))] as const
          } catch {
            return [id, null] as const
          }
        }),
      )
      if (cancelled) return
      artRef.current = {
        plate,
        fighter: Object.fromEntries(fighterEntries.filter((entry) => entry[1])),
        partner: Object.fromEntries(partnerEntries.filter((entry) => entry[1])),
      }
      plateCache.current = null
      lastDrawKey.current = ''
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
      if (snap.trial.stepIndex > lastStepRef.current && snap.trial.lastSuccessFrame !== null) {
        reactingUntil.current = snap.frame + 18
        clock.onContact({
          strength: 'medium',
          outcome: snap.hitFlash === 'block' ? 'block' : 'hit',
        })
      }
      if (snap.trial.status === 'idle' || snap.trial.status === 'fail' || snap.trial.status === 'running') {
        if (lastStatusRef.current !== snap.trial.status && snap.trial.status !== 'running') {
          reactingUntil.current = 0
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
      const cssW = wrap.clientWidth || 640
      const cssH = wrap.clientHeight || 220
      const raster = stageRasterForPreset(view.graphicsPreset, cssW, cssH, window.devicePixelRatio || 1)
      const dpr = raster.drawScale
      if (canvas.width !== raster.backingW || canvas.height !== raster.backingH) {
        canvas.width = raster.backingW
        canvas.height = raster.backingH
        canvas.style.width = `${cssW}px`
        canvas.style.height = `${cssH}px`
        plateCache.current = null
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const layout = fitStagePlate(cssW, cssH)
      const side = snap?.side ?? 'p1'
      const facing = facingSign(side)
      const fighterX = side === 'p2' ? layout.partnerX : layout.fighterX
      const partnerX = side === 'p2' ? layout.fighterX : layout.partnerX

      ctx.fillStyle = R1_PLACEMENT.camera.bottomFill
      ctx.fillRect(0, 0, cssW, cssH)

      if (!view.stealth && artRef.current.plate) {
        if (!plateCache.current) {
          const cache = document.createElement('canvas')
          cache.width = Math.max(1, Math.floor(layout.plateW * dpr))
          cache.height = Math.max(1, Math.floor(layout.plateH * dpr))
          const cacheCtx = cache.getContext('2d')
          if (cacheCtx) {
            cacheCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
            cacheCtx.drawImage(artRef.current.plate, 0, 0, layout.plateW, layout.plateH)
            plateCache.current = cache
          }
        }
        if (plateCache.current) {
          ctx.drawImage(plateCache.current, layout.originX, layout.originY, layout.plateW, layout.plateH)
        } else {
          ctx.drawImage(artRef.current.plate, layout.originX, layout.originY, layout.plateW, layout.plateH)
        }
      }

      const lastSuccess = snap?.trial.lastSuccessFrame ?? null
      const executing = lastSuccess !== null ? Math.max(0, (snap?.trial.stepIndex ?? 1) - 1) : 0
      const step = view.trial?.steps[Math.min(executing, (view.trial?.steps.length ?? 1) - 1)]
      const move = (step && findMoveForStep(view.moves, step.notation, step.name)) ?? view.fallbackMove
      const poseId: PoseId =
        lastSuccess === null
          ? snap?.airborne
            ? 'jump_air'
            : snap?.dir === 1 || snap?.dir === 2 || snap?.dir === 3
              ? 'crouch_idle'
              : 'idle'
          : move
            ? poseIdFromSpec(getMoveVisualSpec(move, view.gameId))
            : 'stand_medium'
      const reacting = Boolean(snap && snap.frame <= reactingUntil.current)
      const fighterPose = mapFighterPose(poseId, false)
      const partnerPose = mapPartnerState({
        success: snap?.trial.status === 'success',
        reacting,
      })
      const fighterImg = resolvePoseImage(artRef.current.fighter, fighterPose, 'idle_stance')
      const partnerImg = resolvePoseImage(artRef.current.partner, partnerPose, 'idle')

      drawActor(ctx, fighterImg, fighterImg ? fighterPose : 'idle_stance', fighterX, layout.floorY, layout.scale, facing)
      drawActor(ctx, partnerImg, partnerImg ? partnerPose : 'idle', partnerX, layout.floorY, layout.scale, facing === 1 ? -1 : 1)

      canvas.dataset.mascotState = partnerPose
      canvas.dataset.fighterPose = fighterPose
      canvas.dataset.partnerState = partnerPose
      canvas.dataset.stageDpr = String(dpr)
    }

    const loop = createStageRafLoop({
      draw,
      isIdle: () => {
        const live = getLiveHud()
        const snap = live.snap
        const reacting = Boolean(snap && snap.frame <= reactingUntil.current)
        const key = [
          snap?.trial.status ?? 'idle',
          snap?.trial.stepIndex ?? 0,
          snap?.side ?? 'p1',
          snap?.dir ?? 5,
          snap?.airborne ? 1 : 0,
          reacting ? 1 : 0,
          wrap.clientWidth,
          wrap.clientHeight,
          artRef.current.plate ? 1 : 0,
          viewRef.current.graphicsPreset,
          viewRef.current.reducedMotion ? 1 : 0,
        ].join(':')
        if (lastDrawKey.current === key) return true
        lastDrawKey.current = key
        return false
      },
    })
    loop.start()
    draw()

    const onResize = () => {
      lastDrawKey.current = ''
      plateCache.current = null
      draw()
    }
    window.addEventListener('resize', onResize)

    return () => {
      unsub()
      loop.stop()
      window.removeEventListener('resize', onResize)
    }
  }, [enabled, stealth, graphicsPreset, reducedMotion])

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

