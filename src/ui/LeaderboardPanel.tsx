import { useEffect, useState } from 'react'
import {
  formatTime,
  leaderboardAdapter,
  loadProfile,
  runReceipt,
  saveProfile,
  type LeaderboardEntry,
  type LeaderboardMetric,
  type PlayerProfile,
} from '../storage/leaderboard'

interface Props {
  boardId: string
  stealth: boolean
  refreshKey: number
  onOpenProfile?: (handle: string) => void
}

export function LeaderboardPanel({ boardId, stealth, refreshKey, onOpenProfile }: Props) {
  const [metric, setMetric] = useState<LeaderboardMetric>('time')
  const [rows, setRows] = useState<LeaderboardEntry[]>([])
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile())
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let cancelled = false
    leaderboardAdapter.list({ boardId, metric }).then((list) => {
      if (!cancelled) setRows(list)
    })
    return () => {
      cancelled = true
    }
  }, [boardId, metric, refreshKey])

  const updateProfile = (next: PlayerProfile) => {
    setProfile(next)
    saveProfile(next)
  }

  return (
    <section className="leaderboard" data-testid="leaderboard">
      <header>
        <h2>{stealth ? 'Local log' : 'Leaderboard'}</h2>
        <div className="seg">
          <button
            type="button"
            data-testid="lb-metric-time"
            className={metric === 'time' ? 'on' : ''}
            onClick={() => setMetric('time')}
          >
            {stealth ? 'Clear time' : 'Time to 1st Completion'}
          </button>
          <button
            type="button"
            data-testid="lb-metric-consistency"
            className={metric === 'consistency' ? 'on' : ''}
            onClick={() => setMetric('consistency')}
          >
            {stealth ? 'Hit rate' : 'Consistency / Clean Clear %'}
          </button>
        </div>
      </header>
      <div className="lb-profile">
        <label>
          {stealth ? 'Tag' : 'Player tag'}
          <input
            data-testid="player-tag"
            value={profile.tag}
            onChange={(e) => updateProfile({ ...profile, tag: e.target.value.slice(0, 16) })}
          />
        </label>
        <label>
          {stealth ? 'Device' : 'Controller badge'}
          <select
            data-testid="controller-badge"
            value={profile.controller}
            onChange={(e) => updateProfile({ ...profile, controller: e.target.value })}
          >
            <option value="Hitbox">{stealth ? 'Device A' : 'Hitbox'}</option>
            <option value="Leverless">{stealth ? 'Device B' : 'Leverless'}</option>
            <option value="Fightstick">{stealth ? 'Device C' : 'Fightstick'}</option>
            <option value="Pad">{stealth ? 'Device D' : 'Pad'}</option>
            <option value="Keyboard">{stealth ? 'Device E' : 'Keyboard'}</option>
          </select>
        </label>
      </div>
      <ol data-testid="leaderboard-rows">
        {rows.length === 0 && <li className="empty">{stealth ? 'No runs yet' : 'No local runs yet.'}</li>}
        {rows.slice(0, 10).map((row, i) => (
          <li key={row.id} data-testid={`lb-row-${i}`}>
            <b>
              {i + 1}.{' '}
              {onOpenProfile ? (
                <button type="button" data-testid={`lb-profile-${i}`} onClick={() => onOpenProfile(row.tag)}>
                  {row.tag}
                </button>
              ) : (
                row.tag
              )}
            </b>
            <span>
              {stealth ? 'Device' : row.controller} · {row.date}
            </span>
            <em>
              {metric === 'time' ? formatTime(row.timeMs) : `${row.consistency}% · ${row.attempts} att`}
            </em>
            {row.integrityVerified === true && (
              <span className="socd-badge" data-testid={`socd-verified-${i}`}>
                {stealth ? 'Clean scan' : row.integritySummary || 'SOCD Verified'}
              </span>
            )}
            <button
              type="button"
              data-testid={`copy-receipt-${i}`}
              onClick={async () => {
                await navigator.clipboard.writeText(runReceipt(row))
                setCopied(true)
                window.setTimeout(() => setCopied(false), 1200)
              }}
            >
              {stealth ? 'Copy' : 'Copy Run Receipt'}
            </button>
          </li>
        ))}
      </ol>
      {copied && <p className="hint">{stealth ? 'Copied' : 'Receipt copied.'}</p>}
    </section>
  )
}
