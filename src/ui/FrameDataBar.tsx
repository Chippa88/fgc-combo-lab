import { useState } from 'react'
import { dash, firstFrameNumber, type MoveData } from '../data/frameData'
import { explainFrameField, type FrameField } from '../data/frameExplain'
import { characterWikiUrl, moveClipSearchUrl } from '../data/wiki'
import type { GameDef, GameId } from '../engine/types'
import { NotationChips } from './NotationChips'
import { useLiveHud } from './useLiveHud'

interface Props {
  move: MoveData | null
  game: GameDef
  stealth: boolean
  gameId: GameId
  gameName: string
  characterName: string
  leverless: boolean
  showMeter: boolean
  showStrip: boolean
}

function blockClass(value: string | null | undefined): string {
  const n = firstFrameNumber(value)
  if (n === null) return ''
  if (n > 0) return 'plus'
  if (n < 0) return 'minus'
  return ''
}

export function FrameDataBar({
  move,
  game,
  stealth,
  gameId,
  gameName,
  characterName,
  leverless,
  showMeter,
  showStrip,
}: Props) {
  const { meterPlayhead, sawInput } = useLiveHud()
  const [tip, setTip] = useState<FrameField | null>(null)
  const [linksOpen, setLinksOpen] = useState(false)
  if (!showMeter && !showStrip) return null
  if (!sawInput) return null

  const startup = firstFrameNumber(move?.startup) ?? 0
  const active = firstFrameNumber(move?.active) ?? 0
  const recovery = firstFrameNumber(move?.recovery) ?? 0
  const total = Math.max(1, startup + active + recovery)
  const wiki = characterWikiUrl(gameId, characterName)
  const clips = move ? moveClipSearchUrl(gameName, characterName, move.name) : null

  return (
    <section className="frame-data-bar" data-testid="attack-strip">
      {showStrip && (
        <div className="frame-data-cells">
          <div>
            <span>{stealth ? 'Action' : 'Move'}</span>
            <b data-testid="strip-name">{stealth ? (move ? 'Action' : '—') : (move?.name ?? '—')}</b>
          </div>
          <div>
            <span>{stealth ? 'Input' : 'Notation'}</span>
            <b data-testid="strip-notation">
              {move?.notation ? (
                stealth ? (
                  'Input'
                ) : (
                  <NotationChips game={game} notation={move.notation} leverless={leverless} />
                )
              ) : (
                '—'
              )}
            </b>
          </div>
          <div>
            <span>{stealth ? 'S' : 'Startup'}</span>
            <b data-testid="strip-startup">{dash(move?.startup)}</b>
          </div>
          <div>
            <span>{stealth ? 'A' : 'Active'}</span>
            <b data-testid="strip-active">{dash(move?.active)}</b>
          </div>
          <div>
            <span>{stealth ? 'R' : 'Recovery'}</span>
            <b data-testid="strip-recovery">{dash(move?.recovery)}</b>
          </div>
          <div>
            <span>{stealth ? 'Hit' : 'On Hit'}</span>
            <b data-testid="strip-onhit">{dash(move?.onHit)}</b>
          </div>
          <div>
            <button
              type="button"
              className="frame-tip"
              data-testid="tip-onBlock"
              onClick={() => setTip('onBlock')}
            >
              {stealth ? 'Block' : 'On Block'}
            </button>
            <b data-testid="strip-onblock" className={blockClass(move?.onBlock)}>
              {dash(move?.onBlock)}
            </b>
          </div>
          {!stealth && (
            <div className="link-pop">
              <button
                type="button"
                data-testid="wiki-badge"
                onClick={() => setLinksOpen((v) => !v)}
              >
                Wiki
              </button>
              {linksOpen && (
                <div className="link-pop-menu">
                  <a href={wiki.href} target="_blank" rel="noreferrer">
                    {wiki.label}
                  </a>
                  {clips && (
                    <a data-testid="watch-clips" href={clips} target="_blank" rel="noreferrer">
                      Clips
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
      {showMeter && (
        <div className="frame-meter compact" data-testid="frame-meter">
          <div className={`meter-track ${stealth ? 'neutral' : ''}`} data-testid="frame-meter-bar">
            <i className="startup" style={{ width: `${(startup / total) * 100}%` }} />
            <i className="active" style={{ width: `${(active / total) * 100}%` }} />
            <i className="recovery" style={{ width: `${(recovery / total) * 100}%` }} />
            {meterPlayhead !== null && (
              <b
                className="playhead"
                style={{ left: `${Math.min(100, Math.max(0, (meterPlayhead / total) * 100))}%` }}
              />
            )}
          </div>
          <span data-testid="frame-meter-total" className="sr-only">
            {move ? `${dash(move.startup)} / ${dash(move.active)} / ${dash(move.recovery)}` : '—'}
          </span>
          <span data-testid="frame-adv-hit" className="sr-only">
            {dash(move?.onHit)}
          </span>
          <span data-testid="frame-adv-block" className={`sr-only ${blockClass(move?.onBlock)}`}>
            {dash(move?.onBlock)}
          </span>
        </div>
      )}
      {tip && !stealth && (
        <p className="frame-explain" data-testid="frame-explain">
          {explainFrameField(move, tip)}
        </p>
      )}
    </section>
  )
}
