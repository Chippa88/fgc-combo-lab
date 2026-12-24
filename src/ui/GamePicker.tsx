import { useState } from 'react'
import { GAMES } from '../data/games'
import { gameAccent } from '../data/gameAccent'
import type { GameId } from '../engine/types'

interface Props {
  gameId: GameId
  stealth: boolean
  onPick: (id: GameId) => void
}

export function GamePicker({ gameId, stealth, onPick }: Props) {
  const [open, setOpen] = useState(false)
  const current = GAMES.find((g) => g.id === gameId) ?? GAMES[0]!
  const index = GAMES.findIndex((g) => g.id === current.id)
  return (
    <div className="game-picker" data-testid="game-tabs">
      <button
        type="button"
        className="game-picker-btn"
        data-testid="game-picker"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onPointerUp={(e) => e.currentTarget.blur()}
      >
        <i className="accent-pip" style={{ background: stealth ? '#666' : gameAccent(current.id) }} />
        {stealth ? `Set ${String(index + 1).padStart(2, '0')}` : current.shortName}
      </button>
      {open && (
        <div className="game-picker-pop" role="listbox">
          {GAMES.map((g, i) => (
            <button
              key={g.id}
              type="button"
              data-testid={`game-${g.id}`}
              className={g.id === gameId ? 'on' : ''}
              onClick={() => {
                onPick(g.id)
                setOpen(false)
              }}
            >
              <i className="accent-pip" style={{ background: stealth ? '#666' : gameAccent(g.id) }} />
              {stealth ? `Set ${String(i + 1).padStart(2, '0')}` : g.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
