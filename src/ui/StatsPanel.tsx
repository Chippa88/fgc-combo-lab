import { useEffect, useMemo, useState } from 'react'
import { GAMES } from '../data/games'
import { loadRoster } from '../data/frameData'
import type { GameId } from '../engine/types'
import { formatTime, loadAllLocalRuns, type LeaderboardEntry, type PlayerProfile } from '../storage/leaderboard'
import {
  exportProgressBackup,
  parseProgressBackup,
  type ControllerType,
  type MasteryEntryType,
  type MasteryState,
} from '../storage/mastery'
import {
  computeAbility,
  computeHardWork,
  flexCardText,
  type AbilityStats,
  type HardWorkStats,
  type StatFilters,
} from '../storage/stats'

interface Props {
  stealth: boolean
  mastery: MasteryState
  runs: LeaderboardEntry[]
  profile: PlayerProfile
  onImport: (mastery: MasteryState) => void
  onOpenProfile?: () => void
}

const CONTROLLERS: Array<ControllerType | 'all'> = ['all', 'Hitbox', 'Fightstick', 'Gamepad', 'Keyboard']
const CATEGORIES: Array<MasteryEntryType | 'all'> = ['all', 'move', 'bnb', 'legendary', 'trial']

export function StatsPanel({ stealth, mastery, runs, profile, onImport, onOpenProfile }: Props) {
  const [lens, setLens] = useState<'ability' | 'hardwork'>('ability')
  const [filters, setFilters] = useState<StatFilters>({
    gameId: 'all',
    characterId: 'all',
    category: 'all',
    controller: 'all',
  })
  const [characters, setCharacters] = useState<{ id: string; name: string }[]>([])
  const [ability, setAbility] = useState<AbilityStats | null>(null)
  const [hardWork, setHardWork] = useState<HardWorkStats | null>(null)
  const [copied, setCopied] = useState(false)
  const [backup, setBackup] = useState('')

  useEffect(() => {
    if (filters.gameId === 'all') {
      setCharacters([])
      return
    }
    void loadRoster(filters.gameId).then((file) => {
      setCharacters(file?.characters.map((c) => ({ id: c.id, name: c.name })) ?? [])
    })
  }, [filters.gameId])

  useEffect(() => {
    const allRuns = runs.length ? runs : loadAllLocalRuns()
    void computeAbility(mastery, allRuns, filters).then(setAbility)
    void computeHardWork(mastery, filters).then(setHardWork)
  }, [mastery, runs, filters])

  const card = useMemo(() => {
    if (!ability || !hardWork) return ''
    if (stealth) {
      return [
        `Diagnostics · ${profile.tag}`,
        `Precision ${ability.perfectRate}% · Volume ${hardWork.lifetimeAttempts} reps`,
      ].join('\n')
    }
    return flexCardText({
      tag: profile.tag,
      controller: profile.controller,
      ability,
      hardWork,
    })
  }, [ability, hardWork, profile, stealth])

  return (
    <section className="stats-panel" data-testid="stats-panel">
      <header>
        <p className="kicker">{stealth ? 'Metrics' : 'Stats / Profile'}</p>
        <h1>{stealth ? 'Performance sheet' : `${profile.tag} · Player Card`}</h1>
        {onOpenProfile && (
          <button type="button" data-testid="stats-open-profile" onClick={onOpenProfile}>
            {stealth ? 'Open card' : 'View public profile'}
          </button>
        )}
      </header>
      <div className="seg" data-testid="stats-lens">
        <button
          type="button"
          data-testid="lens-ability"
          className={lens === 'ability' ? 'on' : ''}
          onClick={() => setLens('ability')}
        >
          {stealth ? 'Precision' : 'Ability'}
        </button>
        <button
          type="button"
          data-testid="lens-hardwork"
          className={lens === 'hardwork' ? 'on' : ''}
          onClick={() => setLens('hardwork')}
        >
          {stealth ? 'Volume' : 'Hard Work'}
        </button>
      </div>
      <div className="stat-filters" data-testid="stats-filters">
        <select
          data-testid="filter-game"
          value={filters.gameId}
          onChange={(e) =>
            setFilters((f) => ({ ...f, gameId: e.target.value as GameId | 'all', characterId: 'all' }))
          }
        >
          <option value="all">{stealth ? 'All sets' : 'All games'}</option>
          {GAMES.map((g, i) => (
            <option key={g.id} value={g.id}>
              {stealth ? `Set ${String.fromCharCode(65 + i)}` : g.shortName}
            </option>
          ))}
        </select>
        <select
          data-testid="filter-character"
          value={filters.characterId}
          onChange={(e) => setFilters((f) => ({ ...f, characterId: e.target.value }))}
        >
          <option value="all">{stealth ? 'All profiles' : 'All characters'}</option>
          {characters.map((c, i) => (
            <option key={c.id} value={c.id}>
              {stealth ? `Profile ${i + 1}` : c.name}
            </option>
          ))}
        </select>
        <select
          data-testid="filter-category"
          value={filters.category}
          onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value as MasteryEntryType | 'all' }))}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          data-testid="filter-controller"
          value={filters.controller}
          onChange={(e) => setFilters((f) => ({ ...f, controller: e.target.value as ControllerType | 'all' }))}
        >
              {CONTROLLERS.map((c) => (
            <option key={c} value={c}>
              {stealth && c !== 'all' ? 'Device' : c}
            </option>
          ))}
        </select>
      </div>

      {lens === 'ability' && ability && (
        <div className="stat-grid" data-testid="ability-stats">
          <article>
            <span>{stealth ? 'Clean rate' : 'Just Frame Perfect Rate'}</span>
            <b>{ability.perfectRate}%</b>
          </article>
          <article>
            <span>{stealth ? 'Advanced clears' : 'Legendary clears'}</span>
            <b>{ability.legendaryClears}</b>
          </article>
          <article>
            <span>{stealth ? 'Peak clears' : 'Godlike clears'}</span>
            <b>{ability.godlikeClears}</b>
          </article>
          <article>
            <span>{stealth ? 'Fastest run' : 'Fastest Boss Rush'}</span>
            <b>{ability.fastestBossRushMs === null ? '—' : formatTime(ability.fastestBossRushMs)}</b>
          </article>
          <article>
            <span>Clean-input precision</span>
            <b>{ability.cleanInputPrecision}%</b>
          </article>
        </div>
      )}

      {lens === 'hardwork' && hardWork && (
        <div className="stat-grid" data-testid="hardwork-stats">
          <article>
            <span>Lifetime reps</span>
            <b>{hardWork.lifetimeAttempts}</b>
          </article>
          <article>
            <span>{stealth ? 'Catalog completion' : 'Move-Dex completion'}</span>
            <b>
              {hardWork.moveDexCleared} / {hardWork.moveDexTotal}
            </b>
          </article>
          <article>
            <span>{stealth ? 'Daily streak' : 'Daily Boss Rush streak'}</span>
            <b>{hardWork.dailyStreak}</b>
          </article>
          <article>
            <span>Characters at 100% ★ Clear</span>
            <b>{hardWork.charactersFullyCleared}</b>
          </article>
        </div>
      )}

      <div className="player-card" data-testid="player-card">
        <pre data-testid="flex-card">{card}</pre>
        <button
          type="button"
          data-testid="copy-flex-card"
          onClick={async () => {
            await navigator.clipboard.writeText(card)
            setCopied(true)
            window.setTimeout(() => setCopied(false), 1200)
          }}
        >
          {stealth ? 'Copy summary' : 'Copy Flex Card'}
        </button>
        {copied && <span className="hint">Copied.</span>}
      </div>

      <div className="backup-row">
        <button
          type="button"
          data-testid="export-progress"
          onClick={() => {
            const json = exportProgressBackup({ mastery, profile, exportedAt: new Date().toISOString() })
            setBackup(json)
            void navigator.clipboard.writeText(json)
          }}
        >
          Export JSON
        </button>
        <textarea
          data-testid="import-progress"
          value={backup}
          onChange={(e) => setBackup(e.target.value)}
          placeholder="Paste progress JSON"
        />
        <button
          type="button"
          data-testid="import-progress-apply"
          onClick={() => {
            try {
              const parsed = parseProgressBackup(backup) as { mastery?: MasteryState }
              if (parsed.mastery) onImport(parsed.mastery)
            } catch {
              setBackup('Invalid JSON backup')
            }
          }}
        >
          Import JSON
        </button>
      </div>
    </section>
  )
}
