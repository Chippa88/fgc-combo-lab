import { HITBOX_DIR, LEVERLESS_DIR } from '../data/notationChips'
import type { GameDef, HistoryEntry } from '../engine/types'
import { visibleHistory } from './historyDisplay'

interface Props {
  entries: HistoryEntry[]
  game: GameDef
  stealth: boolean
  leverless?: boolean
}

export function InputHistory({ entries, game, stealth, leverless }: Props) {
  const defs = [...game.buttons, ...game.macros]
  const rows = visibleHistory(entries)
  return (
    <aside className="history input-history-glass hud-input-history" data-testid="input-history">
      <header>
        <h2>{stealth ? 'Event log' : 'Input history'}</h2>
        <span>newest first</span>
      </header>
      <ol>
        {rows.length === 0 && <li className="empty">Waiting for input</li>}
        {rows.map((entry) => (
          <li key={entry.id}>
            <span className="arrow" aria-label={`direction ${entry.dir}`}>
              {leverless
                ? LEVERLESS_DIR[entry.dir].map((label) => (
                    <i key={label} className="dir-btn">
                      {label}
                    </i>
                  ))
                : HITBOX_DIR[entry.dir]}
            </span>
            <span className="btns">
              {entry.buttons.map((id) => {
                const def = defs.find((b) => b.id === id)
                return (
                  <i
                    key={id}
                    className="atk-chip"
                    style={stealth ? undefined : { background: def?.color ?? '#888' }}
                  >
                    {def?.short ?? id}
                  </i>
                )
              })}
            </span>
            <span className="frames">{entry.frames}f</span>
          </li>
        ))}
      </ol>
    </aside>
  )
}
