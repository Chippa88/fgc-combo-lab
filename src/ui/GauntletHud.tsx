import { formatTime } from '../storage/leaderboard'
import type { RushRunState } from '../data/bossRush'
import { runConsistency } from '../data/bossRush'

interface Props {
  run: RushRunState
  now: number
  stealth: boolean
}

export function GauntletHud({ run, now, stealth }: Props) {
  const elapsed = (run.finished ? run.startedAt : now) - run.startedAt
  const live = run.finished ? 0 : now - run.startedAt
  return (
    <div className="gauntlet-hud" data-testid="gauntlet-hud">
      <div>
        <span>{stealth ? 'Stage' : 'Stage progress'}</span>
        <b data-testid="stage-progress">
          Stage {Math.min(run.stageIndex + 1, run.stages.length)} / {run.stages.length}
        </b>
      </div>
      <div>
        <span>{stealth ? 'Clock' : 'Speedrun stopwatch'}</span>
        <b data-testid="stopwatch">{formatTime(run.finished ? elapsed : live)}</b>
      </div>
      <div>
        <span>{stealth ? 'Tries' : 'Attempts'}</span>
        <b data-testid="rush-attempts">{run.attempts}</b>
      </div>
      <div>
        <span>{stealth ? 'Hit rate' : 'Clean-clear consistency'}</span>
        <b data-testid="rush-consistency">{runConsistency(run)}%</b>
      </div>
    </div>
  )
}
