import { chargeAvailable } from '../engine/charge'
import type { ChargeState, Dir, GameDef } from '../engine/types'
import type { VisualizerLayout } from '../storage/visualizer'

interface Props {
  dir: Dir
  held: string[]
  game: GameDef
  charge: ChargeState
  chargeNeed?: { dir: 'back' | 'down'; frames: number }
  cancelElapsed: number | null
  cancelMax: number
  stealth: boolean
  socdX: boolean
  socdY: boolean
  airborne?: boolean
  showCancel?: boolean
  compact?: boolean
  layout?: VisualizerLayout
}

const DIRS: { dir: Dir; label: string; cls: string }[] = [
  { dir: 7, label: '↖', cls: 'd7' },
  { dir: 8, label: '↑', cls: 'd8' },
  { dir: 9, label: '↗', cls: 'd9' },
  { dir: 4, label: '←', cls: 'd4' },
  { dir: 5, label: '·', cls: 'd5' },
  { dir: 6, label: '→', cls: 'd6' },
  { dir: 1, label: '↙', cls: 'd1' },
  { dir: 2, label: '↓', cls: 'd2' },
  { dir: 3, label: '↘', cls: 'd3' },
]

export function ControllerViz({
  dir,
  held,
  game,
  charge,
  chargeNeed,
  cancelElapsed,
  cancelMax,
  stealth,
  socdX,
  socdY,
  airborne,
  showCancel = true,
  compact = false,
  layout = 'hitbox',
}: Props) {
  const back = chargeAvailable(charge, 'back')
  const down = chargeAvailable(charge, 'down')
  const need = chargeNeed?.frames ?? 50
  const live = chargeNeed?.dir === 'down' ? down : back
  const pct = Math.min(100, (live / need) * 100)
  const cancelPct =
    cancelElapsed === null ? 0 : Math.min(100, (cancelElapsed / Math.max(1, cancelMax)) * 100)

  return (
    <section className={`viz ${compact ? 'compact' : ''} layout-${layout}`} data-testid="controller-viz" data-layout={layout}>
      <div className="pad">
        <div className="dirs">
          {DIRS.map((d) => (
            <span key={d.dir} className={`cell ${d.cls} ${dir === d.dir && dir !== 5 ? 'on' : ''}`}>
              {d.label}
            </span>
          ))}
        </div>
        <div className="attacks">
          <div className="row">
            {game.buttons.slice(0, Math.ceil(game.buttons.length / 2)).map((b) => (
              <span
                key={b.id}
                className={`atk ${held.includes(b.id) ? 'on' : ''}`}
                style={stealth ? undefined : { ['--pip' as string]: b.color }}
              >
                {b.short}
              </span>
            ))}
          </div>
          <div className="row">
            {game.buttons.slice(Math.ceil(game.buttons.length / 2)).map((b) => (
              <span
                key={b.id}
                className={`atk ${held.includes(b.id) ? 'on' : ''}`}
                style={stealth ? undefined : { ['--pip' as string]: b.color }}
              >
                {b.short}
              </span>
            ))}
          </div>
          <div className="row macros">
            {game.macros.map((b) => (
              <span
                key={b.id}
                className={`atk macro ${held.includes(b.id) || ((b.chord?.every((c) => held.includes(c)) ?? false) && (!b.chordAny?.length || b.chordAny.some((c) => held.includes(c)))) ? 'on' : ''}`}
              >
                {b.short}
              </span>
            ))}
          </div>
        </div>
      </div>
      {!compact && <div className="meters">
        {game.id === '2xko' ? (
          <>
            <label>
              {stealth ? 'Air timer' : 'Air state'}
              <b data-testid="air-state">{airborne ? 'j.' : 'ground'}</b>
            </label>
            <div className="bar" data-testid="air-bar">
              <i style={{ width: airborne ? '100%' : '0%' }} className={airborne ? 'ready' : ''} />
            </div>
          </>
        ) : (
          <>
            <label>
              {stealth ? 'Hold meter' : chargeNeed?.dir === 'down' ? 'Charge ↓' : 'Charge ←'}
              <b data-testid="charge-frames">
                {live}/{need}f
              </b>
            </label>
            <div className="bar" data-testid="charge-bar">
              <i style={{ width: `${pct}%` }} className={live >= need ? 'ready' : ''} />
            </div>
          </>
        )}
        {showCancel && (
          <>
            <label>
              {stealth ? 'Window' : 'Cancel window'}
              <b>
                {cancelElapsed === null ? '—' : `${cancelElapsed}f / ${cancelMax}f`}
              </b>
            </label>
            <div className="bar window" data-testid="cancel-bar">
              <i style={{ width: `${cancelPct}%` }} />
            </div>
          </>
        )}
        {(socdX || socdY) && (
          <p className="socd-flag" data-testid="socd-flag">
            SOCD overlap cleaned
          </p>
        )}
        {airborne && (
          <p className="socd-flag" data-testid="air-flag">
            {stealth ? 'Air state' : 'Airborne · j. inputs live'}
          </p>
        )}
      </div>}
    </section>
  )
}
