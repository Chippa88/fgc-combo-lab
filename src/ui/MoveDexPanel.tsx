import { useEffect, useMemo, useState } from 'react'
import type { GameId } from '../engine/types'
import {
  MOVEDEX_CATEGORIES,
  catalogTotals,
  entryRates,
  entryStatus,
  loadCharacterEntries,
  loadCharacterProgress,
  loadGameProgress,
  pct,
  type CharacterDexProgress,
  type GameDexProgress,
  type MoveDexCategory,
  type MoveDexEntry,
} from '../data/movedex'
import { loadCoverage } from '../data/frameData'
import type { MasteryState, MasteryStatus } from '../storage/mastery'

interface Props {
  stealth: boolean
  mastery: MasteryState
  onDrill: (entry: MoveDexEntry) => void
}

type StatusFilter = 'all' | MasteryStatus | 'clear-only'

export function MoveDexPanel({ stealth, mastery, onDrill }: Props) {
  const [games, setGames] = useState<GameDexProgress[]>([])
  const [gameId, setGameId] = useState<GameId | null>(null)
  const [characters, setCharacters] = useState<CharacterDexProgress[]>([])
  const [characterId, setCharacterId] = useState<string | null>(null)
  const [entries, setEntries] = useState<MoveDexEntry[]>([])
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'clear' | 'perfect'>('clear')
  const [category, setCategory] = useState<MoveDexCategory | 'all'>('all')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [totals, setTotals] = useState({ characters: 0, moves: 0, bnbs: 0, legendary: 0 })

  useEffect(() => {
    void loadCoverage().then((coverage) => setTotals(catalogTotals(coverage)))
    void loadGameProgress(mastery).then(setGames)
  }, [mastery])

  useEffect(() => {
    if (!gameId) return
    void loadCharacterProgress(gameId, mastery).then(setCharacters)
  }, [gameId, mastery])

  useEffect(() => {
    if (!gameId || !characterId) return
    const character = characters.find((c) => c.characterId === characterId)
    void loadCharacterEntries(gameId, characterId, character?.characterName ?? characterId).then(setEntries)
  }, [gameId, characterId, characters])

  const visibleCharacters = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...characters]
      .filter((c) => !q || c.characterName.toLowerCase().includes(q))
      .sort((a, b) =>
        sort === 'perfect'
          ? pct(b.perfect, b.total) - pct(a.perfect, a.total)
          : pct(b.cleared, b.total) - pct(a.cleared, a.total),
      )
  }, [characters, query, sort])

  const visibleEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false
      const st = entryStatus(mastery, entry)
      if (status === 'unstarted' && st !== 'unstarted') return false
      if (status === 'clear-only' && st !== 'clear') return false
      if (status === 'perfect' && st !== 'perfect') return false
      return true
    })
  }, [entries, category, status, mastery])

  return (
    <section className="movedex" data-testid="movedex">
      <header className="movedex-head">
        <div>
          <p className="kicker">{stealth ? 'Catalog' : 'Move-Dex'}</p>
          <h1>{stealth ? 'Completion catalog' : 'Master checklist'}</h1>
          <p className="summary" data-testid="movedex-totals">
            {totals.characters} characters · {totals.moves} moves · {totals.bnbs} BnBs · {totals.legendary} Legendary
          </p>
        </div>
        {gameId && (
          <button
            type="button"
            data-testid="movedex-back"
            onClick={() => {
              if (characterId) setCharacterId(null)
              else setGameId(null)
            }}
          >
            Back
          </button>
        )}
      </header>

      {!gameId && (
        <div className="dex-grid" data-testid="movedex-games">
          {games.map((game) => (
            <button
              key={game.gameId}
              type="button"
              className="dex-card"
              data-testid={`movedex-game-${game.gameId}`}
              onClick={() => setGameId(game.gameId)}
            >
              <strong>{stealth ? game.shortName : game.name}</strong>
              <span>
                ★ {game.cleared} / {game.total} · ★★ {game.perfect} / {game.total}
              </span>
              <i className="bar">
                <b style={{ width: `${pct(game.cleared, game.total)}%` }} />
              </i>
              <em>
                {pct(game.cleared, game.total)}% Clear · {pct(game.perfect, game.total)}% Frame-Clean
              </em>
            </button>
          ))}
        </div>
      )}

      {gameId && !characterId && (
        <div data-testid="movedex-characters">
          <div className="dex-tools">
            <input
              data-testid="movedex-char-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={stealth ? 'Filter profiles' : 'Search characters'}
            />
            <div className="seg">
              <button type="button" className={sort === 'clear' ? 'on' : ''} onClick={() => setSort('clear')}>
                Clear %
              </button>
              <button
                type="button"
                data-testid="movedex-sort-perfect"
                className={sort === 'perfect' ? 'on' : ''}
                onClick={() => setSort('perfect')}
              >
                Perfect %
              </button>
            </div>
          </div>
          <div className="dex-grid">
            {visibleCharacters.map((character) => (
              <button
                key={character.characterId}
                type="button"
                className="dex-card"
                data-testid={`movedex-char-${character.characterId}`}
                onClick={() => setCharacterId(character.characterId)}
              >
                <strong>{character.characterName}</strong>
                <span>
                  ★ {character.cleared}/{character.total} · ★★ {character.perfect}/{character.total}
                </span>
                <em>
                  {pct(character.cleared, character.total)}% · {character.perfectRate}% Perfect
                </em>
              </button>
            ))}
          </div>
        </div>
      )}

      {gameId && characterId && (
        <div data-testid="movedex-checklist">
          <div className="seg cats" data-testid="movedex-category-filters">
            {MOVEDEX_CATEGORIES.map((item) => (
              <button
                key={item.id}
                type="button"
                data-testid={`movedex-cat-${item.id}`}
                className={category === item.id ? 'on' : ''}
                onClick={() => setCategory(item.id)}
              >
                {stealth ? item.stealth : item.label}
              </button>
            ))}
          </div>
          <div className="seg" data-testid="movedex-status-filters">
            {(
              [
                ['all', 'All'],
                ['unstarted', 'Unstarted'],
                ['clear-only', '★ Clear Only'],
                ['perfect', '★★ Frame-Clean'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-testid={`movedex-status-${id}`}
                className={status === id ? 'on' : ''}
                onClick={() => setStatus(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="dex-list">
            {visibleEntries.map((entry) => {
              const st = entryStatus(mastery, entry)
              const rates = entryRates(mastery, entry)
              return (
                <div key={`${entry.entryType}:${entry.entryId}`} className="dex-row" data-testid={`movedex-entry-${entry.entryId}`}>
                  <div>
                    <strong>
                      {st === 'perfect' ? '★★ ' : st === 'clear' ? '★ ' : ''}
                      {entry.name}
                    </strong>
                    <span>{entry.notation}</span>
                    <em data-testid={`movedex-rates-${entry.entryId}`}>{rates.label}</em>
                  </div>
                  <button
                    type="button"
                    data-testid={`drill-${entry.entryId}`}
                    onClick={() => onDrill(entry)}
                  >
                    {stealth ? 'Run' : 'Drill Now'}
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
