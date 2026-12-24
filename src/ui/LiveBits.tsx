import { formatTimingDeltaChip } from '../engine/timingDelta'
import type { GameDef, TrialDef } from '../engine/types'
import { ControllerViz } from './ControllerViz'
import { InputHistory } from './InputHistory'
import { NotationChips } from './NotationChips'
import { ProLabBar } from './ProLabBar'
import { useLiveHud } from './useLiveHud'

export function LiveComboRail({
  trial,
  game,
  stealth,
  leverless,
}: {
  trial: TrialDef | null
  game: GameDef
  stealth: boolean
  leverless: boolean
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
}: {
  game: GameDef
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
