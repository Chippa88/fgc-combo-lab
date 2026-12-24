import { useMemo, useState, type ReactNode } from 'react'
import { advantagePillLabel, formatAdvantageValue } from '../data/advantageLabel'
import { dash, type MoveData } from '../data/frameData'
import { explainFrameField, type FrameField } from '../data/frameExplain'
import { activeHeaderDisplay, findMoveForStep, parseMoveFrames, type FrameCell } from '../data/frameParse'
import { characterWikiUrl, moveClipSearchUrl } from '../data/wiki'
import type { GameDef, GameId, TrialDef } from '../engine/types'
import { NotationChips } from './NotationChips'
import { useLiveHud } from './useLiveHud'

interface Props {
  move: MoveData | null
  moves?: MoveData[]
  trial?: TrialDef | null
  game: GameDef
  stealth: boolean
  gameId: GameId
  gameName: string
  characterName: string
  leverless: boolean
  showMeter: boolean
  showStrip: boolean
  overlay?: boolean
  chargeSlot?: ReactNode
}

function blockClass(value: string | null | undefined): string {
  if (!value) return ''
  const match = String(value).match(/[+-]?\d+/)
  if (!match) return ''
  const n = Number(match[0])
  if (n > 0) return 'plus'
  if (n < 0) return 'minus'
  return ''
}

function cellClass(cell: FrameCell, stealth: boolean): string {
  if (stealth) return `meter-cell hatch-neutral${cell.hatched ? ' hatched' : ''}`
  return `meter-cell ${cell.kind}${cell.hatched ? ' hatched' : ''}`
}

function executingMove(
  fallback: MoveData | null,
  moves: MoveData[] | undefined,
  trial: TrialDef | null | undefined,
  stepIndex: number,
  lastSuccessFrame: number | null,
  status: string | undefined,
): MoveData | null {
  if (fallback && !trial) return fallback
  if (!moves?.length || !trial?.steps.length) return fallback
  const executing =
    lastSuccessFrame !== null
      ? Math.max(0, status === 'running' ? stepIndex - 1 : Math.max(0, stepIndex - 1))
      : 0
  const step = trial.steps[Math.min(executing, trial.steps.length - 1)]
  if (!step) return fallback
  return findMoveForStep(moves, step.notation, step.name) ?? fallback
}

export function FrameDataBar({
  move,
  moves,
  trial,
  game,
  stealth,
  gameId,
  gameName,
  characterName,
  leverless,
  showMeter,
  showStrip,
  overlay = false,
  chargeSlot,
}: Props) {
  const { meterPlayhead, sawInput, snap } = useLiveHud()
  const [tip, setTip] = useState<FrameField | null>(null)
  const [linksOpen, setLinksOpen] = useState(false)
  const liveMove = useMemo(
    () =>
      executingMove(
        move,
        moves,
        trial,
        snap?.trial.stepIndex ?? 0,
        snap?.trial.lastSuccessFrame ?? null,
        snap?.trial.status,
      ),
    [move, moves, trial, snap?.trial.stepIndex, snap?.trial.lastSuccessFrame, snap?.trial.status],
  )
  if (!showMeter && !showStrip) return null
  if (!overlay && !sawInput) return null

  const parsed = parseMoveFrames(liveMove, gameId)
  const activeHeader = activeHeaderDisplay(liveMove, parsed)
  const wiki = characterWikiUrl(gameId, characterName)
  const clips = liveMove ? moveClipSearchUrl(gameName, characterName, liveMove.name) : null
  const total = parsed.totalCells
  const playhead = meterPlayhead
  const p1Label = snap?.side === 'p2' ? 'P2' : 'P1'
  const p2Label = snap?.side === 'p2' ? 'P1' : 'P2'
  const outcome = snap?.hitFlash === 'block' ? 'block' : 'hit'

  return (
    <section className={`frame-data-bar ${overlay ? 'overlay' : ''}`} data-testid="attack-strip">
      {chargeSlot}
      {showStrip && (
        <div className="frame-data-cells">
          <div>
            <span>{stealth ? 'Action' : 'Move'}</span>
            <b data-testid="strip-name">{stealth ? (liveMove ? 'Action' : '—') : (liveMove?.name ?? '—')}</b>
          </div>
          <div>
            <span>{stealth ? 'Input' : 'Notation'}</span>
            <b data-testid="strip-notation">
              {liveMove?.notation ? (
                stealth ? (
                  'Input'
                ) : (
                  <NotationChips game={game} notation={liveMove.notation} leverless={leverless} />
                )
              ) : (
                '—'
              )}
            </b>
          </div>
          <div>
            <span>{stealth ? 'S' : 'Startup'}</span>
            <b data-testid="strip-startup">{dash(liveMove?.startup)}</b>
          </div>
          <div>
            <span>{stealth ? 'A' : 'Active'}</span>
            <b data-testid="strip-active" title={activeHeader.tooltip ?? undefined}>
              {activeHeader.label}
            </b>
          </div>
          <div>
            <span>{stealth ? 'R' : 'Recovery'}</span>
            <b data-testid="strip-recovery">{dash(liveMove?.recovery)}</b>
          </div>
          <div>
            <span>{stealth ? 'Hit' : 'On Hit'}</span>
            <b
              data-testid="strip-onhit"
              className={blockClass(parsed.onHitLabel)}
              title={parsed.onHitTooltip ?? undefined}
            >
              {formatAdvantageValue(parsed.onHitLabel)}
              {parsed.onHitDerived && (
                <i className="derived-badge" data-testid="onhit-derived" title={parsed.onHitTooltip ?? undefined}>
                  derived
                </i>
              )}
            </b>
          </div>
          <div>
            <button
              type="button"
              className="frame-tip stacked"
              data-testid="tip-onBlock"
              onClick={() => setTip('onBlock')}
            >
              {stealth ? 'Block' : 'On Block'}
            </button>
            <b data-testid="strip-onblock" className={blockClass(parsed.onBlockLabel)}>
              {formatAdvantageValue(parsed.onBlockLabel)}
            </b>
          </div>
          {parsed.cancelLabel && (
            <div>
              <span>{stealth ? 'Chain' : 'Cancel'}</span>
              <b data-testid="strip-cancel">{stealth ? 'Chain' : parsed.cancelLabel}</b>
            </div>
          )}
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
          <div className="meter-rows" data-testid="frame-meter-bar">
            <div className="meter-row">
              <span className="meter-side">{p1Label}</span>
              <div className={`meter-cells ${stealth ? 'neutral' : ''}`}>
                {parsed.cells.map((c, i) => (
                  <i
                    key={`p1-${i}`}
                    className={`${cellClass(c, stealth)}${i === parsed.cells.length - 1 && c.kind === 'recovery' ? ' rec-end' : ''}`}
                    title={c.tooltip ?? c.label}
                    data-kind={c.kind}
                  >
                    {c.label && (c.hatched || c.kind === 'unknown' || c.kind === 'projectile') ? c.label : ''}
                  </i>
                ))}
                {playhead !== null && (
                  <b
                    className="playhead"
                    data-testid="frame-meter-playhead"
                    style={{ left: `${Math.min(100, Math.max(0, ((playhead + 0.5) / total) * 100))}%` }}
                  />
                )}
              </div>
            </div>
            <div className="meter-row stun">
              <span className="meter-side">{p2Label}</span>
              <div className={`meter-cells stun-row ${stealth ? 'neutral' : ''}`}>
                {parsed.stunCells.length === 0
                  ? parsed.cells.map((_, i) => (
                      <i key={`p2-${i}`} className="meter-cell empty" title={parsed.onHitLabel === '—' ? 'On Hit not listed' : undefined}>
                        {i === parsed.firstActiveIndex && parsed.onHitLabel === '—' ? '—' : ''}
                      </i>
                    ))
                  : parsed.stunCells.map((c, i) => (
                      <i
                        key={`p2-${i}`}
                        className={cellClass(
                          outcome === 'block' && c.kind === 'stun-hit'
                            ? { ...c, kind: 'stun-block', hatched: true }
                            : c,
                          stealth,
                        )}
                      />
                    ))}
              </div>
            </div>
          </div>
          <div className="meter-adv">
            <span className="meter-legend">
              <i className="swatch startup" /> {stealth ? 'Wind-up' : 'Startup (S-1)'}
            </span>
            <span className="meter-legend">
              <i className="swatch active" /> {stealth ? 'Hit window' : 'Active'}
            </span>
            <span className="meter-legend">
              <i className="swatch recovery" /> {stealth ? 'Recover' : 'Recovery'}
            </span>
            <span className="meter-legend">
              <i className="swatch stun" /> {stealth ? 'Stun' : 'Stun'}
            </span>
            {parsed.unknownActive && (
              <span className="meter-legend" title="Active frames not listed in wiki">
                <i className="swatch unknown" /> {stealth ? '?' : 'Active ?'}
              </span>
            )}
            <span className="meter-adv-pill">
              <b data-testid="frame-adv-hit" className={blockClass(parsed.onHitLabel)} title={parsed.onHitTooltip ?? undefined}>
                {advantagePillLabel('hit', parsed.onHitLabel, stealth)}
                {parsed.onHitDerived && (
                  <i className="derived-badge" data-testid="meter-onhit-derived" title={parsed.onHitTooltip ?? undefined}>
                    derived
                  </i>
                )}
              </b>
              <b data-testid="frame-adv-block" className={blockClass(parsed.onBlockLabel)}>
                {advantagePillLabel('block', parsed.onBlockLabel, stealth)}
              </b>
            </span>
            {parsed.recoveryDerived && (
              <span className="meter-derived" title="derived from Total">
                R derived from Total
              </span>
            )}
            {parsed.flashTag && <span className="meter-flash">{parsed.flashTag}</span>}
          </div>
          <span data-testid="frame-meter-total" className="sr-only">
            {liveMove ? `${dash(liveMove.startup)} / ${activeHeader.label} / ${dash(liveMove.recovery)}` : '—'}
          </span>
        </div>
      )}
      {tip && !stealth && (
        <p className="frame-explain" data-testid="frame-explain">
          {explainFrameField(liveMove, tip)}
        </p>
      )}
    </section>
  )
}
