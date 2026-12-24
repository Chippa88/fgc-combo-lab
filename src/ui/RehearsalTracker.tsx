import { REHEARSAL_REP_TARGET } from '../data/trackTypes'
import { consistencyPct, type RehearsalStats } from '../storage/rehearsal'

interface Props {
  stats: RehearsalStats
  stealth: boolean
}

export function RehearsalTracker({ stats, stealth }: Props) {
  const pct = consistencyPct(stats)
  return (
    <div className="rehearsal-tracker" data-testid="rehearsal-tracker">
      <div>
        <span>{stealth ? 'Clean reps' : 'Rehearsal Reps'}</span>
        <b data-testid="clean-reps">
          {stats.cleanReps}/{REHEARSAL_REP_TARGET} Clean Reps
        </b>
      </div>
      <div>
        <span>{stealth ? 'Best run' : 'Personal best streak'}</span>
        <b data-testid="best-streak">{stats.bestStreak}</b>
      </div>
      <div>
        <span>{stealth ? 'Hit rate' : 'Lifetime consistency'}</span>
        <b data-testid="rehearsal-consistency">{pct}%</b>
      </div>
    </div>
  )
}
