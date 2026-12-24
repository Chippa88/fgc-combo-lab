import { useMemo, useState } from 'react'
import { formatAdvantageValue } from '../data/advantageLabel'
import { dash, MOVE_CATEGORIES, type MoveData } from '../data/frameData'
import { parseMoveFrames } from '../data/frameParse'
import { stripMoveNotesHtml } from '../data/stripHtml'
import { masteryKey, recordRates, type MasteryState } from '../storage/mastery'
import type { GameDef, GameId } from '../engine/types'
import { NotationChips } from './NotationChips'

interface Props {
  moves: MoveData[]
  activeId: string | null
  loading: boolean
  stealth: boolean
  source: string | null
  gameId: GameId
  characterId: string
  mastery: MasteryState
  game: GameDef
  leverless?: boolean
  onPick: (move: MoveData) => void
  onClose?: () => void
}

export function MoveList({
  moves,
  activeId,
  loading,
  stealth,
  source,
  gameId,
  characterId,
  mastery,
  game,
  leverless,
  onPick,
  onClose,
}: Props) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string>('all')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return moves.filter((m) => {
      if (category !== 'all' && m.category !== category) return false
      if (!q) return true
      return `${m.name} ${m.notation} ${stripMoveNotesHtml(m.notes) ?? ''}`.toLowerCase().includes(q)
    })
  }, [moves, query, category])

  return (
    <section className="move-list" data-testid="move-list">
      <header>
        <h2>{stealth ? 'Action list' : 'Move List'}</h2>
        <span data-testid="move-count">{loading ? 'Loading…' : `${filtered.length}`}</span>
        {onClose && (
          <button type="button" data-testid="move-list-close" onClick={onClose}>
            Close
          </button>
        )}
      </header>
      <input
        data-testid="move-search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={stealth ? 'Filter actions' : 'Search moves or notation'}
      />
      <div className="seg cats">
        <button
          type="button"
          className={category === 'all' ? 'on' : ''}
          onClick={() => setCategory('all')}
        >
          All
        </button>
        {MOVE_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={category === c.id ? 'on' : ''}
            onClick={() => setCategory(c.id)}
          >
            {stealth ? c.stealth : c.label}
          </button>
        ))}
      </div>
      <div className="move-table" data-testid="move-table">
        {filtered.map((move) => {
          const parsed = parseMoveFrames(move, gameId)
          return (
          <button
            key={move.id}
            type="button"
            data-testid={`move-${move.id}`}
            className={activeId === move.id ? 'on' : ''}
            onClick={() => onPick(move)}
          >
            <strong>{stealth ? 'Action' : move.name}</strong>
            <em className={stealth ? undefined : 'note-pills'}>
              {stealth ? 'Input' : <NotationChips game={game} notation={move.notation} leverless={leverless} />}
            </em>
            <span>
              {dash(move.startup)} / {formatAdvantageValue(parsed.onHitLabel)}
              {parsed.onHitDerived && (
                <i
                  className="derived-badge"
                  data-testid={`move-onhit-derived-${move.id}`}
                  title={parsed.onHitTooltip ?? undefined}
                >
                  derived
                </i>
              )}
              {' / '}
              {formatAdvantageValue(parsed.onBlockLabel)}
            </span>
            <span data-testid={`move-rates-${move.id}`}>
              {recordRates(mastery[masteryKey(gameId, characterId, 'move', move.id)]).label}
            </span>
          </button>
          )
        })}
        {!loading && filtered.length === 0 && (
          <p className="empty">No listed moves match this filter.</p>
        )}
      </div>
      {source && !stealth && <p className="source-note">Source: {source}</p>}
    </section>
  )
}
