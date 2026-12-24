import { useState } from 'react'
import { dash, type MoveData } from '../data/frameData'
import { explainFrameField, type FrameField } from '../data/frameExplain'
import { characterWikiUrl, moveClipSearchUrl } from '../data/wiki'
import type { GameId } from '../engine/types'

interface Props {
  move: MoveData | null
  stealth: boolean
  gameId: GameId
  gameName: string
  characterName: string
}

export function AttackStrip({ move, stealth, gameId, gameName, characterName }: Props) {
  const [tip, setTip] = useState<FrameField | null>(null)
  const cells: { label: string; stealth: string; value: string; test: string; field?: FrameField }[] = [
    { label: 'Move', stealth: 'Action', value: move?.name ?? '—', test: 'strip-name' },
    { label: 'Notation', stealth: 'Input', value: move?.notation || '—', test: 'strip-notation' },
    { label: 'Guard', stealth: 'Level', value: dash(move?.guard), test: 'strip-guard' },
    { label: 'Startup', stealth: 'S', value: dash(move?.startup), test: 'strip-startup', field: 'startup' },
    { label: 'Active', stealth: 'A', value: dash(move?.active), test: 'strip-active', field: 'active' },
    { label: 'Recovery', stealth: 'R', value: dash(move?.recovery), test: 'strip-recovery', field: 'recovery' },
    { label: 'On Hit', stealth: 'Hit', value: dash(move?.onHit), test: 'strip-onhit', field: 'onHit' },
    { label: 'On Block', stealth: 'Block', value: dash(move?.onBlock), test: 'strip-onblock', field: 'onBlock' },
    { label: 'Damage', stealth: 'Value', value: dash(move?.damage), test: 'strip-damage' },
    { label: 'Cancel', stealth: 'Follow', value: dash(move?.cancel), test: 'strip-cancel', field: 'cancel' },
  ]
  const wiki = characterWikiUrl(gameId, characterName)
  const clips = move ? moveClipSearchUrl(gameName, characterName, move.name) : null

  return (
    <section className="attack-strip" data-testid="attack-strip">
      {cells.map((cell) => (
        <div key={cell.test}>
          {cell.field && !stealth ? (
            <button
              type="button"
              className="frame-tip"
              data-testid={`tip-${cell.field}`}
              onMouseEnter={() => setTip(cell.field ?? null)}
              onFocus={() => setTip(cell.field ?? null)}
              onClick={() => setTip(cell.field ?? null)}
            >
              {cell.label}
            </button>
          ) : (
            <span>{stealth ? cell.stealth : cell.label}</span>
          )}
          <b data-testid={cell.test}>{cell.value}</b>
        </div>
      ))}
      {tip && !stealth && (
        <p className="frame-explain" data-testid="frame-explain">
          {explainFrameField(move, tip)}
        </p>
      )}
      {!stealth && (
        <div className="wiki-row">
          <a data-testid="wiki-badge" href={wiki.href} target="_blank" rel="noreferrer">
            {wiki.label}
          </a>
          {clips && (
            <a data-testid="watch-clips" href={clips} target="_blank" rel="noreferrer">
              Watch Move / Tech Clips
            </a>
          )}
        </div>
      )}
    </section>
  )
}
