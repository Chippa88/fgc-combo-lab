import { useMemo, useState } from 'react'
import { GAMES } from '../data/games'
import {
  catalogStages,
  challengeUrl,
  dailyStages,
  encodeChallenge,
  gameBnbStages,
  gameLegendaryStages,
  todayStamp,
  ultimateStages,
  type ChallengePayload,
  type RushRules,
  type RushStage,
} from '../data/bossRush'
import type { GameId } from '../engine/types'
import { LeaderboardPanel } from './LeaderboardPanel'

interface Props {
  stealth: boolean
  gameId: GameId
  dailyDone: boolean
  refreshKey: number
  onStart: (payload: ChallengePayload) => void
  onOpenProfile?: (handle: string) => void
}

export function BossRushPanel({ stealth, gameId, dailyDone, refreshKey, onStart, onOpenProfile }: Props) {
  const date = todayStamp()
  const [custom, setCustom] = useState<RushStage[]>([])
  const [rules, setRules] = useState<RushRules>('standard')
  const [maxAttempts, setMaxAttempts] = useState(3)
  const [share, setShare] = useState('')
  const catalog = useMemo(() => catalogStages(), [])

  const start = (payload: ChallengePayload) => {
    onStart(payload)
  }

  const toggleStage = (stage: RushStage) => {
    setCustom((prev) => {
      const key = `${stage.gameId}:${stage.trialId}`
      if (prev.some((s) => `${s.gameId}:${s.trialId}` === key)) {
        return prev.filter((s) => `${s.gameId}:${s.trialId}` !== key)
      }
      return [...prev, stage]
    })
  }

  const makeChallenge = () => {
    if (custom.length === 0) return
    const payload: ChallengePayload = {
      v: 1,
      kind: 'custom',
      rules,
      maxAttempts,
      stages: custom,
    }
    const code = encodeChallenge(payload)
    const url = challengeUrl(code)
    setShare(url)
    window.history.replaceState(null, '', url)
  }

  return (
    <div className="boss-lobby" data-testid="boss-lobby">
      <section>
        <h2>{stealth ? "Today's set" : 'Daily sequence run'}</h2>
        <p className="summary">
          {stealth
            ? `Seed ${date}. Same sequence for every player today.`
            : `Date-seeded gauntlet for ${date}. Every player gets the same warm-up today.`}
        </p>
        <div className="rush-meta">
          <span className="date-badge" data-testid="daily-date">
            {date}
          </span>
          {dailyDone && (
            <span className="stamp" data-testid="daily-stamp">
              {stealth ? 'Cleared today' : 'Daily completion stamp'}
            </span>
          )}
        </div>
        <button
          type="button"
          data-testid="start-daily"
          onClick={() =>
            start({
              v: 1,
              kind: 'daily',
              rules: 'standard',
              maxAttempts: 0,
              stages: dailyStages(date),
              date,
            })
          }
        >
          {stealth ? 'Start today' : 'Start Daily sequence run'}
        </button>
        <LeaderboardPanel
          boardId={`daily:${date}`}
          stealth={stealth}
          refreshKey={refreshKey}
          onOpenProfile={onOpenProfile}
        />
      </section>

      <section>
        <h2>{stealth ? 'Set runs' : 'Per-game sequence runs'}</h2>
        <div className="rush-grid">
          {GAMES.map((g) => (
            <div key={g.id} className="rush-card">
              <strong>{stealth ? `Set ${String(GAMES.indexOf(g) + 1).padStart(2, '0')}` : g.name}</strong>
              <button
                type="button"
                data-testid={`start-bnb-rush-${g.id}`}
                onClick={() =>
                  start({
                    v: 1,
                    kind: 'game-bnb',
                    gameId: g.id,
                    rules: 'standard',
                    maxAttempts: 0,
                    stages: gameBnbStages(g.id),
                  })
                }
              >
                {stealth ? 'Drill rush' : 'BnB Rehearsal Rush'}
              </button>
              <button
                type="button"
                data-testid={`start-leg-rush-${g.id}`}
                onClick={() =>
                  start({
                    v: 1,
                    kind: 'game-legendary',
                    gameId: g.id,
                    rules: 'standard',
                    maxAttempts: 0,
                    stages: gameLegendaryStages(g.id),
                  })
                }
              >
                {stealth ? 'Hard rush' : 'Advanced sequence run'}
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          data-testid="start-ultimate"
          onClick={() =>
            start({
              v: 1,
              kind: 'ultimate',
              rules: 'standard',
              maxAttempts: 0,
              stages: ultimateStages(),
            })
          }
        >
          {stealth ? 'All sets' : 'Cross-game ultimate run'}
        </button>
      </section>

      <section>
        <h2>{stealth ? 'Custom sequence' : 'Custom Challenge Run Builder'}</h2>
        <div className="seg">
          {(['standard', 'sudden-death', 'max-attempts'] as RushRules[]).map((rule) => (
            <button
              key={rule}
              type="button"
              data-testid={`rule-${rule}`}
              className={rules === rule ? 'on' : ''}
              onClick={() => setRules(rule)}
            >
              {rule === 'standard'
                ? stealth
                  ? 'Open'
                  : 'Standard'
                : rule === 'sudden-death'
                  ? stealth
                    ? 'One drop'
                    : 'Sudden Death'
                  : stealth
                    ? 'Limited'
                    : 'Max Attempts'}
            </button>
          ))}
        </div>
        {rules === 'max-attempts' && (
          <label className="check">
            {stealth ? 'Tries' : 'Max attempts per stage'}
            <input
              data-testid="max-attempts"
              type="number"
              min={1}
              max={20}
              value={maxAttempts}
              onChange={(e) => setMaxAttempts(Number(e.target.value) || 1)}
            />
          </label>
        )}
        <div className="challenge-picks" data-testid="challenge-picks">
          {catalog
            .filter((s) => s.gameId === gameId)
            .map((stage) => {
              const on = custom.some((s) => s.trialId === stage.trialId && s.gameId === stage.gameId)
              return (
                <button
                  key={`${stage.gameId}:${stage.trialId}`}
                  type="button"
                  data-testid={`pick-${stage.trialId}`}
                  className={on ? 'on' : ''}
                  onClick={() => toggleStage(stage)}
                >
                  {stage.kind === 'bnb' ? 'BnB' : 'Leg'} · {stage.characterId}
                </button>
              )
            })}
        </div>
        <div className="rush-actions">
          <button
            type="button"
            data-testid="make-challenge"
            onClick={makeChallenge}
            disabled={custom.length === 0}
          >
            {stealth ? 'Make code' : 'Generate Shareable Challenge Link'}
          </button>
          <button
            type="button"
            data-testid="start-custom"
            disabled={custom.length === 0}
            onClick={() =>
              start({
                v: 1,
                kind: 'custom',
                rules,
                maxAttempts,
                stages: custom,
              })
            }
          >
            {stealth ? 'Run custom' : 'Start Custom Challenge'}
          </button>
        </div>
        {share && (
          <p className="share-link" data-testid="challenge-link">
            {share}
          </p>
        )}
      </section>
    </div>
  )
}
