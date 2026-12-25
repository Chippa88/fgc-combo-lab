import { useEffect, useRef, useState, type ReactNode } from 'react'
import { chargeAvailable } from '../engine/charge'
import { formatTimingDeltaChip } from '../engine/timingDelta'
import type { GameDef, TrialDef } from '../engine/types'
import { ControllerViz } from './ControllerViz'
import { InputHistory } from './InputHistory'
import { NotationChips } from './NotationChips'
import { HUD_ASSET_FILES, hudAssetUrl } from '../stage/assetCatalog'
import { ProLabBar } from './ProLabBar'
import { useLiveHud } from './useLiveHud'

export function LiveComboRail({
  trial,
  game,
  stealth,
  leverless,
  cancelSlot,
}: {
  trial: TrialDef | null
  game: GameDef
  stealth: boolean
  leverless: boolean
  cancelSlot?: ReactNode
}) {
  const { snap } = useLiveHud()
  return (
    <ol className="steps" data-testid="step-list">
      {trial?.steps.map((st, i) => {
        const idx = snap?.trial.stepIndex ?? 0
        const failed = snap?.trial.status === 'fail' && i === idx
        const state =
          snap?.trial.status === 'success' || i < idx ? 'done' : i === idx ? 'now' : 'wait'
        const delta = snap?.timingDelta
        return (
          <li
            key={st.id}
            className={`${state}${failed ? ' drop' : ''}${snap?.trial.coach?.kind === 'electric' && i === idx - 1 ? ' just' : ''}`}
            data-testid={`step-${i}`}
          >
            <b>{stealth ? `Step ${i + 1}` : st.name}</b>
            {stealth ? <span>Input {i + 1}</span> : <NotationChips game={game} notation={st.notation} leverless={leverless} />}
            {failed && delta && (
              <em
                className={`delta-chip ${delta.kind}`}
                data-testid="step-timing-delta"
              >
                {formatTimingDeltaChip(delta)}
              </em>
            )}
            {state === 'now' && snap?.timingDeltaLabel && !failed && (
              <em data-testid="step-timing-delta">{snap.timingDeltaLabel}</em>
            )}
            {state === 'now' && cancelSlot}
          </li>
        )
      })}
    </ol>
  )
}

export function LiveCoach({ stealth, enabled }: { stealth: boolean; enabled: boolean }) {
  const { snap } = useLiveHud()
  if (!enabled) return null
  return (
    <div className={`coach ${snap?.trial.coach?.kind ?? 'info'}`} data-testid="coaching">
      {snap?.trial.coach?.text ??
        (stealth
          ? 'Perform the listed sequence. Timing is measured in frames.'
          : 'Trial is armed. Hit the first step — cancel windows are live.')}
    </div>
  )
}

export function LiveStatus({
  trial,
  e2e,
  onRetry,
  onClear,
  onSloppy,
  onFail,
}: {
  trial: TrialDef | null
  e2e: boolean
  onRetry: () => void
  onClear: () => void
  onSloppy: () => void
  onFail: () => void
}) {
  const { snap } = useLiveHud()
  return (
    <div className="status-line">
      <span data-testid="trial-status">{snap?.trial.status ?? 'idle'}</span>
      <span data-testid="current-step">
        Step {(snap?.trial.stepIndex ?? 0) + (snap?.trial.status === 'success' ? 0 : 1)} /{' '}
        {trial?.steps.length ?? 0}
      </span>
      <button type="button" data-testid="retry-trial" onClick={onRetry}>
        Retry
      </button>
      {e2e && (
        <>
          <button type="button" data-testid="e2e-clear" onClick={onClear}>
            E2E clear
          </button>
          <button type="button" data-testid="e2e-clear-sloppy" onClick={onSloppy}>
            E2E sloppy clear
          </button>
          <button type="button" data-testid="e2e-fail" onClick={onFail}>
            E2E fail
          </button>
        </>
      )}
    </div>
  )
}

export function LiveController({
  game,
  trial,
  stealth,
  showCancel,
  compact = false,
}: {
  game: GameDef
  trial: TrialDef | null
  stealth: boolean
  showCancel: boolean
  compact?: boolean
}) {
  const { snap } = useLiveHud()
  if (!snap) return null
  const step = trial?.steps[snap.trial.stepIndex]
  const chargeNeed = trial?.steps.find((s) => s.chargeFrames)
    ? {
        dir: (step?.chargeDir ?? trial.steps.find((s) => s.chargeDir)?.chargeDir ?? 'back') as
          | 'back'
          | 'down',
        frames: step?.chargeFrames ?? trial.steps.find((s) => s.chargeFrames)?.chargeFrames ?? 50,
      }
    : undefined
  return (
    <ControllerViz
      dir={snap.dir}
      held={snap.held}
      game={game}
      charge={snap.charge}
      chargeNeed={chargeNeed}
      cancelElapsed={snap.cancelElapsed}
      cancelMax={snap.cancelMax}
      stealth={stealth}
      socdX={snap.socdX}
      socdY={snap.socdY}
      airborne={snap.airborne}
      showCancel={showCancel}
      compact={compact}
    />
  )
}

export function LiveHistory({
  game,
  stealth,
  leverless,
}: {
  game: GameDef
  stealth: boolean
  leverless: boolean
}) {
  const { snap } = useLiveHud()
  if (!snap) return null
  return <InputHistory entries={snap.history} game={game} stealth={stealth} leverless={leverless} />
}

export function LiveHealthBars({
  stealth,
  gameLabel,
  stanceLabel,
  streak,
  timerLabel,
  timerPaused,
}: {
  stealth: boolean
  gameLabel?: string
  stanceLabel?: string
  streak?: number
  timerLabel?: string
  timerPaused?: boolean
}) {
  const { snap } = useLiveHud()
  const [health, setHealth] = useState(100)
  const [trail, setTrail] = useState(100)
  const lastStep = useRef(0)
  const lastStatus = useRef('idle')
  const trailHold = useRef(0)

  useEffect(() => {
    if (!snap) return
    if (snap.trial.status === 'running' && lastStatus.current !== 'running') {
      setHealth(100)
      setTrail(100)
    }
    if (snap.trial.stepIndex > lastStep.current && snap.trial.lastSuccessFrame !== null) {
      if (snap.hitFlash !== 'block') {
        setHealth((h) => Math.max(0, h - 8))
        trailHold.current = 18
      }
    }
    lastStep.current = snap.trial.stepIndex
    lastStatus.current = snap.trial.status
  }, [snap])

  useEffect(() => {
    if (trail <= health) {
      setTrail(health)
      return
    }
    const id = window.setTimeout(() => {
      if (trailHold.current > 0) {
        trailHold.current -= 1
        return
      }
      setTrail((t) => Math.max(health, t - 100 / 18))
    }, 1000 / 60)
    return () => window.clearTimeout(id)
  }, [trail, health])

  const p1 = snap?.side === 'p2' ? 'P2' : 'P1'
  const hits = Math.max(0, snap?.trial.stepIndex ?? 0)
  const damage = Math.round((100 - health) * 24.5)
  return (
    <div className="hud-chamfer hud-chamfer--cyan hud-health" data-testid="hud-health">
      <div className="hud-chamfer-inner hud-health-inner hud-skew-row">
      {!stealth && (
        <img
          className="hud-p1-avatar hud-decorative-asset"
          data-testid="hud-p1-avatar"
          src={hudAssetUrl(HUD_ASSET_FILES.p1Avatar)}
          alt=""
        />
      )}
      <div className="health-side p1">
        <span>{stealth ? 'A' : `${p1} // KICKBOXER OC`}</span>
        <div className="health-meta">
          <b>{stealth ? 'FORM' : `${gameLabel ?? 'SF6'} · ${stanceLabel ?? 'FOOTSIES'}`}</b>
          <b>STREAK {String(streak ?? 0).padStart(2, '0')}</b>
        </div>
        <div className="health-track hud-skew">
          <i className="health-fill full hud-unskew" />
          <span className="health-segs" aria-hidden="true">
            <i /><i /><i /><i /><i />
          </span>
        </div>
      </div>
      <div className={`health-timer${timerPaused ? ' paused' : ''}`}>
        {!stealth && (
          <img
            className="hud-timer-hex hud-decorative-asset"
            data-testid="hud-timer-hex"
            src={hudAssetUrl(HUD_ASSET_FILES.timerHex)}
            alt=""
          />
        )}
        <span className="hud-mono">{stealth ? '99' : timerLabel ?? '∞'}</span>
      </div>
      <div className="health-side dummy">
        <span>{stealth ? 'Target' : 'P2 // HEAVY BAG'}</span>
        <div className="health-meta">
          <b>
            {hits} HITS · {damage.toLocaleString()} DMG
          </b>
        </div>
        <div className="health-track hud-skew">
          <i className="health-trail hud-gauge-trail" style={{ width: `${trail}%` }} />
          <i className="health-fill" style={{ width: `${health}%` }} />
          <span className="health-segs" aria-hidden="true">
            <i /><i /><i /><i /><i />
          </span>
        </div>
      </div>
      </div>
    </div>
  )
}

export function LiveChargeCancel({
  trial,
  stealth,
  showCancel,
}: {
  trial: TrialDef | null
  stealth: boolean
  showCancel: boolean
}) {
  const { snap } = useLiveHud()
  if (!snap) return null
  const step = trial?.steps[snap.trial.stepIndex]
  const chargeNeed = trial?.steps.find((s) => s.chargeFrames)
    ? {
        dir: (step?.chargeDir ?? trial.steps.find((s) => s.chargeDir)?.chargeDir ?? 'back') as
          | 'back'
          | 'down',
        frames: step?.chargeFrames ?? trial.steps.find((s) => s.chargeFrames)?.chargeFrames ?? 50,
      }
    : undefined
  const live = chargeNeed?.dir === 'down' ? chargeAvailable(snap.charge, 'down') : chargeAvailable(snap.charge, 'back')
  const need = chargeNeed?.frames ?? 50
  const pct = Math.min(100, (live / need) * 100)
  const cancelPct =
    snap.cancelElapsed === null ? 0 : Math.min(100, (snap.cancelElapsed / Math.max(1, snap.cancelMax)) * 100)
  return (
    <div className="charge-micro charge-micro-inline" data-testid="charge-micro">
      <label>
        {stealth ? 'Hold' : chargeNeed?.dir === 'down' ? 'Charge ↓' : 'Charge ←'}
        <b data-testid="charge-frames">
          {live}/{need}f
        </b>
      </label>
      <div className="bar" data-testid="charge-bar">
        <i style={{ width: `${pct}%` }} className={live >= need ? 'ready' : ''} />
      </div>
      {showCancel && (
        <>
          <label>
            {stealth ? 'Window' : '[★★] Cancel'}
            <b>{snap.cancelElapsed === null ? '—' : `${snap.cancelElapsed}f / ${snap.cancelMax}f`}</b>
          </label>
          <div className="bar window" data-testid="cancel-bar">
            <i style={{ width: `${cancelPct}%` }} />
            <b
              className="cancel-needle"
              data-testid="cancel-needle"
              style={{ left: `${cancelPct}%` }}
            />
            <em className="cancel-hz">60 Hz</em>
          </div>
        </>
      )}
    </div>
  )
}

export function LiveProLab(props: Omit<Parameters<typeof ProLabBar>[0], 'hitFlash' | 'timingDeltaLabel'>) {
  const { snap } = useLiveHud()
  return (
    <ProLabBar
      {...props}
      hitFlash={snap?.hitFlash ?? null}
      timingDeltaLabel={snap?.timingDelta ? formatTimingDeltaChip(snap.timingDelta) : snap?.timingDeltaLabel ?? null}
    />
  )
}
