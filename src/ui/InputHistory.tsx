import { DIR_ARROW } from '../engine/socd'
import type { GameDef, HistoryEntry } from '../engine/types'

interface Props {
  entries: HistoryEntry[]
  game: GameDef
  stealth: boolean
}

export function InputHistory({ entries, game, stealth }: Props) {
  const defs = [...game.buttons, ...game.macros]
  return (
    <aside className="history" data-testid="input-history">
      <header>
        <h2>{stealth ? 'Event log' : 'Input history'}</h2>
        <span>newest first</span>
      </header>
      <ol>
        {entries.length === 0 && <li className="empty">Waiting for input</li>}
        {entries.map((entry) => (
          <li key={entry.id}>
            <span className="arrow" aria-label={`direction ${entry.dir}`}>
              {DIR_ARROW[entry.dir]}
            </span>
            <span className="btns">
              {entry.buttons.map((id) => {
                const def = defs.find((b) => b.id === id)
                return (
                  <i
                    key={id}
                    className="pip"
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
