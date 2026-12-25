import { useEffect, useRef, type ReactNode } from 'react'
import { physicalDirection } from '../engine/sides'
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
  const rail = useRef<HTMLOListElement>(null)
  const current = snap?.trial.stepIndex ?? 0
  useEffect(() => {
    const track = rail.current
    const card = track?.children[current] as HTMLElement | undefined
    if (!track || !card) return
    if (!current) track.scrollLeft = 0
    else if (card.offsetLeft < track.scrollLeft || card.offsetLeft + card.offsetWidth > track.scrollLeft + track.clientWidth) {
      track.scrollLeft = Math.max(0, card.offsetLeft - 24)
    }
  }, [current, trial?.id])
  return (
    <ol ref={rail} className="steps" data-testid="step-list">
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
            <span className="step-index" aria-hidden="true">{state === 'done' ? '✓' : String(i + 1).padStart(2, '0')}</span>
            <b title={stealth ? undefined : st.name}>{stealth ? `Step ${i + 1}` : st.name}</b>
            {stealth ? <span>Input {i + 1}</span> : <NotationChips game={game} notation={st.notation} leverless={leverless} side={snap?.side} />}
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

export function LiveCoach({ stealth, enabled, trial }: { stealth: boolean; enabled: boolean; trial: TrialDef | null }) {
  const { snap } = useLiveHud()
  if (!enabled || !trial) return null
  const cue = stealth ? 'Perform the listed sequence.' : trial.summary || 'Start with the highlighted input.'
  const message = snap?.trial.coach?.text ?? cue
  return (
    <div className={`coach ${snap?.trial.coach?.kind ?? 'info'}`} data-testid="coaching" role="status" title={message}>
      {message}
    </div>
  )
}

export function LiveStatus({
  trial,
  e2e,
  retryKey,
  onRetry,
  onClear,
  onSloppy,
  onFail,
}: {
  trial: TrialDef | null
  e2e: boolean
  retryKey: string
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
        {trial ? `Step ${Math.min(trial.steps.length, (snap?.trial.stepIndex ?? 0) + (snap?.trial.status === 'success' ? 0 : 1))} / ${trial.steps.length}` : 'No steps'}
      </span>
      <button type="button" data-testid="retry-trial" onClick={onRetry}>
        Retry <kbd className="hotkey-badge">{retryKey}</kbd>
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
  stealth,
  layout = 'leverless',
  scale = 'm',
  opacity = 85,
  showMacros,
  binds,
}: {
  game: GameDef
  trial: TrialDef | null
  stealth: boolean
  showCancel: boolean
  compact?: boolean
  layout?: import('../storage/visualizer').VisualizerLayout
  scale?: import('../storage/visualizer').VisualizerScale
  opacity?: number
  showMacros?: boolean
  binds?: import('../input/presets').KeyboardBinds
}) {
  const { snap } = useLiveHud()
  if (!snap) return null
  return (
    <ControllerViz
      dir={physicalDirection(snap.dir, snap.side)}
      held={snap.held}
      game={game}
      stealth={stealth}
      layout={layout}
      scale={scale}
      opacity={opacity}
      showMacros={showMacros}
      binds={binds}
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
  playerName,
  stepCount,
  timerLabel,
  timerPaused,
}: {
  stealth: boolean
  gameLabel?: string
  stanceLabel?: string
  playerName: string
  stepCount: number
  timerLabel?: string
  timerPaused?: boolean
}) {
  const { snap } = useLiveHud()
  const p1 = snap?.side === 'p2' ? 'P2' : 'P1'
  const completed = Math.min(stepCount, snap?.trial.stepIndex ?? 0)
  const remaining = stepCount ? 100 * (1 - completed / stepCount) : 100
  const infinity = timerLabel === '∞' && !stealth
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
        <span>{stealth ? 'A' : `${p1}  /  ${playerName}`}</span>
        <div className="health-meta">
          <b>{stealth ? 'FORM' : `${gameLabel ?? 'SF6'} · ${stanceLabel ?? 'FOOTSIES'}`}</b>
        </div>
        <div className="health-track hud-skew">
          <i className="health-fill full hud-unskew" />
          <span className="health-segs" aria-hidden="true">
            <i /><i /><i /><i />
          </span>
        </div>
      </div>
      <div className={`health-timer${timerPaused ? ' paused' : ''}`}>
        {infinity && (
          <img
            className="hud-timer-hex hud-decorative-asset"
            data-testid="hud-timer-hex"
            src={hudAssetUrl(HUD_ASSET_FILES.timerHex)}
            alt="∞"
          />
        )}
        {!infinity && <span className="hud-mono">{stealth ? '99' : timerLabel}</span>}
      </div>
      <div className="health-side dummy">
        <span>{stealth ? 'Target' : `${p1 === 'P1' ? 'P2' : 'P1'}  /  Heavy bag`}</span>
        <div className="health-meta">
          <b>
            {stepCount ? `${completed} / ${stepCount} ${stealth ? 'EVENTS' : 'STEPS'}` : 'FREE'}
          </b>
        </div>
        <div className="health-track hud-skew">
          <i className="health-trail hud-gauge-trail" style={{ width: `${remaining}%` }} />
          <i className="health-fill" style={{ width: `${remaining}%` }} />
          <span className="health-segs" aria-hidden="true">
            <i /><i /><i /><i />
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
    <div className={`charge-micro charge-micro-inline${chargeNeed ? ' has-charge' : ''}`} data-testid="charge-micro">
      {chargeNeed && <>
      <label>
        {stealth ? 'Hold' : chargeNeed?.dir === 'down' ? 'Charge ↓' : snap.side === 'p2' ? 'Charge →' : 'Charge ←'}
        <b data-testid="charge-frames">
          {live}/{need}f
        </b>
      </label>
      <div className="bar" data-testid="charge-bar">
        <i style={{ width: `${pct}%` }} className={live >= need ? 'ready' : ''} />
      </div>
      </>}
      {showCancel && (
        <>
          <label>
            {stealth ? 'Window' : 'Cancel'}
            <b>{snap.cancelElapsed === null ? '—' : `${snap.cancelElapsed}f / ${snap.cancelMax}f`}</b>
          </label>
          <div className="bar window" data-testid="cancel-bar">
            <i style={{ width: `${cancelPct}%` }} />
            <b
              className="cancel-needle"
              data-testid="cancel-needle"
              style={{ left: `${cancelPct}%` }}
            />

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
      hitFlash={snap?.trial.stepIndex ? snap.hitFlash : null}
      timingDeltaLabel={snap?.timingDelta ? formatTimingDeltaChip(snap.timingDelta) : snap?.timingDeltaLabel ?? null}
    />
  )
}
