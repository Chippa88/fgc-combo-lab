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
import { formatAdvantageValue } from '../data/advantageLabel'
import { loadCoverage } from '../data/frameData'
import { parseMoveFrames } from '../data/frameParse'
import type { MasteryState, MasteryStatus } from '../storage/mastery'
import { masteryTier } from '../data/masteryTier'
import { characterWikiUrl, gameWikiUrl, moveClipSearchUrl } from '../data/wiki'
import { GAMES } from '../data/games'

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
            {stealth
              ? `${totals.characters} profiles · ${totals.moves} actions`
              : `${totals.characters} characters · ${totals.moves} moves · ${totals.bnbs} BnBs · ${totals.legendary} Legendary`}
          </p>
          {!stealth && gameId && (
            <a data-testid="movedex-game-wiki" href={gameWikiUrl(gameId).href} target="_blank" rel="noreferrer">
              {gameWikiUrl(gameId).label}
            </a>
          )}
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
              <strong>{stealth ? `Set ${String(games.indexOf(game) + 1).padStart(2, '0')}` : game.name}</strong>
              <span>
                ★ {game.cleared} / {game.total} · ★★ {game.perfect} / {game.total}
              </span>
              <i className={`bar heat ${masteryTier(pct(game.cleared, game.total), pct(game.perfect, game.total)).id}`}>
                <b style={{ width: `${pct(game.cleared, game.total)}%` }} />
              </i>
              <em>
                {pct(game.cleared, game.total)}% · {stealth
                  ? masteryTier(pct(game.cleared, game.total), pct(game.perfect, game.total)).stealth
                  : masteryTier(pct(game.cleared, game.total), pct(game.perfect, game.total)).label}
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
                <strong>{stealth ? `Profile ${visibleCharacters.indexOf(character) + 1}` : character.characterName}</strong>
                <span>
                  ★ {character.cleared}/{character.total} · ★★ {character.perfect}/{character.total}
                </span>
                <i className={`bar heat ${masteryTier(pct(character.cleared, character.total), character.perfectRate).id}`}>
                  <b style={{ width: `${pct(character.cleared, character.total)}%` }} />
                </i>
                <em data-testid={`tier-${character.characterId}`}>
                  {stealth
                    ? masteryTier(pct(character.cleared, character.total), character.perfectRate).stealth
                    : masteryTier(pct(character.cleared, character.total), character.perfectRate).label}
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
                ['perfect', stealth ? 'Mark 2' : '★★ Just Frame'],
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
                    {entry.move && (() => {
                      const parsed = parseMoveFrames(entry.move, entry.gameId)
                      return (
                        <span data-testid={`movedex-onhit-${entry.entryId}`}>
                          {stealth ? 'Hit' : 'On Hit'} {formatAdvantageValue(parsed.onHitLabel)}
                          {parsed.onHitDerived && (
                            <i
                              className="derived-badge"
                              data-testid={`movedex-onhit-derived-${entry.entryId}`}
                              title={parsed.onHitTooltip ?? undefined}
                            >
                              derived
                            </i>
                          )}
                        </span>
                      )
                    })()}
                    <em data-testid={`movedex-rates-${entry.entryId}`}>{rates.label}</em>
                    {!stealth && (
                      <span className="wiki-row">
                        <a
                          href={characterWikiUrl(entry.gameId, entry.characterName).href}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {characterWikiUrl(entry.gameId, entry.characterName).label}
                        </a>
                        <a
                          href={moveClipSearchUrl(
                            GAMES.find((g) => g.id === entry.gameId)?.name ?? entry.gameId,
                            entry.characterName,
                            entry.name,
                          )}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Watch Move / Tech Clips
                        </a>
                      </span>
                    )}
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
