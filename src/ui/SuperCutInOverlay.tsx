import { useEffect, useState } from 'react'
import { getLiveHud, subscribeLiveHud } from '../engine/liveHud'
import type { GameId } from '../engine/types'
import { findMoveForStep } from '../data/frameParse'
import type { MoveData } from '../data/frameData'
import { getMoveVisualSpec } from '../stage/moveVisualMapper'
import { cutInUrl } from '../stage/assetCatalog'
import { CutInPetals } from './CutInPetals'
import {
  cutInBanner,
  cutInDuration,
  cutInLevelForLabel,
  cutInLevelForSpec,
  cutInStageAt,
  type CutInMode,
} from '../stage/superCutIn'
import type { TrialDef } from '../engine/types'

interface Props {
  gameId: GameId
  moves: MoveData[]
  trial: TrialDef | null
  fallbackMove: MoveData | null
  mode: CutInMode
  stealth: boolean
  onActiveChange?: (active: boolean) => void
}

export function SuperCutInOverlay({ gameId, moves, trial, fallbackMove, mode, stealth, onActiveChange }: Props) {
  const [frame, setFrame] = useState(-1)
  const [level, setLevel] = useState<1 | 3>(1)
  const effective: CutInMode = stealth ? 'stealth' : mode
  const duration = cutInDuration(effective)

  useEffect(() => {
    let lastStep = 0
    let startedAt = -1
    const sync = () => {
      const snap = getLiveHud().snap
      if (!snap) return
      if (snap.trial.stepIndex > lastStep && snap.trial.lastSuccessFrame !== null) {
        const step = trial?.steps[Math.max(0, snap.trial.stepIndex - 1)]
        const move = (step && findMoveForStep(moves, step.notation, step.name)) ?? fallbackMove
        const fromStep = step ? cutInLevelForLabel(step.notation, step.name) : null
        const fromMove = move ? cutInLevelForSpec(getMoveVisualSpec(move, gameId), move.notation, move.name) : null
        const nextLevel = fromStep ?? fromMove
        if (nextLevel && duration > 0) {
          setLevel(nextLevel)
          startedAt = snap.frame
        }
      }
      lastStep = snap.trial.stepIndex
      if (startedAt >= 0) {
        const elapsed = snap.frame - startedAt
        setFrame(elapsed)
        if (elapsed >= duration) startedAt = -1
      } else {
        setFrame(-1)
      }
    }
    const unsub = subscribeLiveHud(sync)
    sync()
    return unsub
  }, [duration, fallbackMove, gameId, moves, trial])

  const stage = cutInStageAt(frame, duration)
  const cutInActive = Boolean(stage) && effective !== 'stealth'
  useEffect(() => {
    onActiveChange?.(cutInActive)
    return () => onActiveChange?.(false)
  }, [cutInActive, onActiveChange])
  if (!stage || effective === 'stealth') return null

  return (
    <div
      className={`super-cutin super-cutin-${effective} super-cutin-lvl${level}`}
      data-testid="super-cutin"
      data-level={level}
      style={{ background: `rgba(4, 6, 12, ${stage.backdrop})` }}
    >
      <img
        className="super-cutin-art"
        data-testid="super-cutin-art"
        src={cutInUrl(level)}
        alt=""
        style={{ transform: `translateX(${(1 - stage.slide) * -42}%) rotate(-8deg)` }}
      />
      <CutInPetals active={stage.petals > 0} opacity={stage.petals} />
      <p className="super-cutin-banner" data-testid="super-cutin-banner" style={{ opacity: stage.banner }}>
        {cutInBanner(gameId, level)}
      </p>
    </div>
  )
}
