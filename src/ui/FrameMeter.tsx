import { dash, firstFrameNumber, type MoveData } from '../data/frameData'

interface Props {
  move: MoveData | null
  playhead: number | null
  stealth: boolean
}

export function FrameMeter({ move, playhead, stealth }: Props) {
  const startup = firstFrameNumber(move?.startup) ?? 0
  const active = firstFrameNumber(move?.active) ?? 0
  const recovery = firstFrameNumber(move?.recovery) ?? 0
  const total = Math.max(1, startup + active + recovery)
  const startPct = (startup / total) * 100
  const activePct = (active / total) * 100
  const recPct = (recovery / total) * 100
  const head =
    playhead === null ? null : Math.min(100, Math.max(0, (playhead / total) * 100))

  return (
    <section className="frame-meter" data-testid="frame-meter">
      <header>
        <h2>{stealth ? 'Timing meter' : 'Frame Meter'}</h2>
        <span data-testid="frame-meter-total">
          {move ? `${dash(move.startup)} / ${dash(move.active)} / ${dash(move.recovery)}` : '—'}
        </span>
      </header>
      <div className={`meter-track ${stealth ? 'neutral' : ''}`} data-testid="frame-meter-bar">
        <i className="startup" style={{ width: `${startPct}%` }} />
        <i className="active" style={{ width: `${activePct}%` }} />
        <i className="recovery" style={{ width: `${recPct}%` }} />
        {head !== null && <b className="playhead" style={{ left: `${head}%` }} />}
      </div>
      <div className="meter-legend">
        <span>{stealth ? 'Wind-up' : 'Startup'}</span>
        <span>{stealth ? 'Hit window' : 'Active'}</span>
        <span>{stealth ? 'Recover' : 'Recovery'}</span>
        <span data-testid="frame-adv-hit">
          {stealth ? 'Hit' : 'On Hit'} {dash(move?.onHit)}
        </span>
        <span data-testid="frame-adv-block">
          {stealth ? 'Guard' : 'On Block'} {dash(move?.onBlock)}
        </span>
      </div>
    </section>
  )
}
