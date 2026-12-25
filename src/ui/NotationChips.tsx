import { parseNotationChips, HITBOX_DIR, LEVERLESS_DIR } from '../data/notationChips'
import { physicalDirection, type PlayerSide } from '../engine/sides'
import type { GameDef } from '../engine/types'

interface Props {
  game: GameDef
  notation: string
  stealth?: boolean
  leverless?: boolean
  side?: PlayerSide
}

export function NotationChips({ game, notation, stealth, leverless, side = 'p1' }: Props) {
  const chips = parseNotationChips(game, notation)
  if (chips.length === 0) {
    return <span className="note-fallback">{notation}</span>
  }
  return (
    <span className="note-chips" data-testid="notation-chips">
      {chips.map((chip, i) => {
        if (chip.kind === 'dir') {
          const direction = physicalDirection(chip.dir, side)
          if (leverless) {
            return (
              <span key={`${chip.token}-${i}`} className="dir-cluster">
                {LEVERLESS_DIR[direction].map((label) => (
                  <i key={label} className="dir-btn">
                    {label}
                  </i>
                ))}
              </span>
            )
          }
          return (
            <i key={`${chip.token}-${i}`} className="dir-arrow" aria-label={`direction ${direction}`}>
              {HITBOX_DIR[direction]}{'\uFE0E'}
            </i>
          )
        }
        if (chip.kind === 'btn') {
          return (
            <i
              key={`${chip.id}-${i}`}
              className="atk-chip"
              style={stealth ? undefined : { background: chip.color }}
            >
              {chip.short}
            </i>
          )
        }
        return (
          <span key={`${chip.token}-${i}`} className="note-text">
            {chip.token}
          </span>
        )
      })}
    </span>
  )
}
