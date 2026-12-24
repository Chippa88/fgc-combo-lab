import { useEffect, useMemo, useState } from 'react'
import { GAMES } from '../data/games'
import { masteryTier } from '../data/masteryTier'
import type { GameId } from '../engine/types'
import {
  addTournament,
  publicCombosFor,
  publicKudosCountsByHandle,
  tournamentsFor,
  type CommunityState,
  type CustomComboRecord,
  type KudosBadgeId,
} from '../storage/community'
import type { PlayerProfile } from '../storage/leaderboard'
import { computeAbility, computeHardWork, type AbilityStats, type HardWorkStats } from '../storage/stats'
import type { MasteryState } from '../storage/mastery'
import type { LeaderboardEntry } from '../storage/leaderboard'
import { KudosBar } from './KudosBar'

interface Props {
  stealth: boolean
  handle: string
  ownHandle: string
  profile: PlayerProfile
  community: CommunityState
  mastery: MasteryState
  runs: LeaderboardEntry[]
  onCommunity: (next: CommunityState) => void
  onDrillCombo: (combo: CustomComboRecord) => void
  onSendKudos: (badge: KudosBadgeId, note: string, targetKind: 'profile' | 'combo', targetId: string) => void
}

export function ProfilePanel({
  stealth,
  handle,
  ownHandle,
  profile,
  community,
  mastery,
  runs,
  onCommunity,
  onDrillCombo,
  onSendKudos,
}: Props) {
  const isOwn = handle.toLowerCase() === ownHandle.toLowerCase()
  const combos = publicCombosFor(community, handle)
  const events = tournamentsFor(community, handle)
  const counts = publicKudosCountsByHandle(community, handle)
  const [ability, setAbility] = useState<AbilityStats | null>(null)
  const [hardWork, setHardWork] = useState<HardWorkStats | null>(null)
  useEffect(() => {
    const filters = { gameId: 'all' as const, characterId: 'all' as const, category: 'all' as const, controller: 'all' as const }
    void computeAbility(mastery, runs, filters).then(setAbility)
    void computeHardWork(mastery, filters).then(setHardWork)
  }, [mastery, runs])
  const connectedPct =
    hardWork && hardWork.moveDexTotal > 0
      ? Math.round((hardWork.moveDexCleared / hardWork.moveDexTotal) * 100)
      : 0
  const justPct = ability?.perfectRate ?? 0
  const tier = masteryTier(connectedPct, justPct)
  const [eventName, setEventName] = useState('')
  const [gameId, setGameId] = useState<GameId>('sf6')
  const [placement, setPlacement] = useState('Top 8')
  const [eventDate, setEventDate] = useState('2026-12-24')
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [comboTarget, setComboTarget] = useState<string | null>(null)

  const highlights = useMemo(
    () => ({
      ability: `${ability?.perfectRate ?? 0}% · ${ability?.legendaryClears ?? 0}`,
      hardWork: `${hardWork?.lifetimeAttempts ?? 0} · ${connectedPct}%`,
    }),
    [ability, hardWork, connectedPct],
  )

  return (
    <section className="profile-panel" data-testid="profile-panel">
      <header className="profile-head">
        <div>
          <p className="kicker">{stealth ? 'Card' : 'Public Profile'}</p>
          <h1 data-testid="profile-handle">{handle}</h1>
          <p>
            <span className="controller-badge" data-testid="profile-controller">
              {stealth ? 'Device' : profile.controller}
            </span>
            <span className={`tier-badge tier-${tier.id}`} data-testid="profile-tier">
              {stealth ? tier.stealth : tier.label}
            </span>
          </p>
        </div>
        <div className="stat-grid">
          <article>
            <span>{stealth ? 'Precision' : 'Ability'}</span>
            <b>{highlights.ability}</b>
          </article>
          <article>
            <span>{stealth ? 'Volume' : 'Hard Work'}</span>
            <b>{highlights.hardWork}</b>
          </article>
        </div>
      </header>

      <KudosBar
        stealth={stealth}
        counts={counts}
        canSend={!isOwn || true}
        onSend={(badge, note) => onSendKudos(badge, note, comboTarget ? 'combo' : 'profile', comboTarget ?? handle)}
      />

      {isOwn && (
        <p className="hint">
          <button
            type="button"
            data-testid="open-demo-profile"
            onClick={() => {
              const url = new URL(window.location.href)
              url.searchParams.set('profile', 'LABPARTNER')
              window.location.assign(url.toString())
            }}
          >
            {stealth ? 'Open sample card' : 'Open demo partner profile'}
          </button>
        </p>
      )}

      <h2>{stealth ? 'Shared scripts' : 'Public Custom Combos'}</h2>
      <ul className="profile-combos" data-testid="profile-combos">
        {combos.length === 0 && <li className="empty">{stealth ? 'None' : 'No public combos yet.'}</li>}
        {combos.map((combo) => (
          <li key={combo.id}>
            <div>
              <b>{combo.name}</b>
              <span>{combo.notation}</span>
            </div>
            <button
              type="button"
              data-testid={`drill-combo-${combo.id}`}
              onClick={() => onDrillCombo(combo)}
            >
              {stealth ? 'Run' : 'Drill This Combo'}
            </button>
            <button type="button" onClick={() => setComboTarget(combo.id)}>
              {stealth ? 'Mark script' : 'Badge this combo'}
            </button>
          </li>
        ))}
      </ul>

      <h2>{stealth ? 'Events' : 'Tournament History & Placements'}</h2>
      <ul data-testid="tournament-list">
        {events.length === 0 && <li className="empty">{stealth ? 'None logged' : 'No tournaments logged yet.'}</li>}
        {events.map((row) => (
          <li key={row.id} data-testid={`tourney-${row.id}`}>
            <b>{row.eventName}</b>
            <span>
              {stealth ? 'Set' : GAMES.find((g) => g.id === row.gameId)?.shortName} · {row.placement} · {row.eventDate}
            </span>
            {row.url && (
              <a href={row.url} target="_blank" rel="noreferrer">
                {stealth ? 'Link' : 'Event page'}
              </a>
            )}
          </li>
        ))}
      </ul>

      {isOwn && (
        <form
          className="tourney-form"
          data-testid="tournament-form"
          onSubmit={(e) => {
            e.preventDefault()
            const result = addTournament(community, {
              id: `t-${Date.now()}`,
              ownerId: community.localUserId,
              ownerHandle: ownHandle,
              eventName,
              gameId,
              placement,
              eventDate,
              url,
            })
            if (result.error) {
              setError(result.error)
              return
            }
            setError('')
            onCommunity(result.state)
            setEventName('')
            setUrl('')
          }}
        >
          <input
            data-testid="tourney-name"
            placeholder={stealth ? 'Event' : 'Event name'}
            value={eventName}
            onChange={(e) => setEventName(e.target.value)}
          />
          <select data-testid="tourney-game" value={gameId} onChange={(e) => setGameId(e.target.value as GameId)}>
            {GAMES.map((g, i) => (
              <option key={g.id} value={g.id}>
                {stealth ? `Set ${String.fromCharCode(65 + i)}` : g.shortName}
              </option>
            ))}
          </select>
          <input
            data-testid="tourney-placement"
            placeholder={stealth ? 'Place' : 'Placement / Rank'}
            value={placement}
            onChange={(e) => setPlacement(e.target.value)}
          />
          <input
            data-testid="tourney-date"
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
          />
          <input
            data-testid="tourney-url"
            placeholder="https://"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button type="submit" data-testid="tourney-save">
            {stealth ? 'Log event' : 'Log tournament'}
          </button>
          {error && (
            <p className="hint" data-testid="tourney-error">
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  )
}
