import { useState } from 'react'
import type { Dir, GameDef } from '../engine/types'
import type { KeyboardBinds } from '../input/presets'
import { keycapLabel, type VisualizerLayout, type VisualizerScale } from '../storage/visualizer'

interface Props {
  dir: Dir
  held: string[]
  game: GameDef
  stealth: boolean
  layout?: VisualizerLayout
  scale?: VisualizerScale
  opacity?: number
  showMacros?: boolean
  binds?: KeyboardBinds
}

const LEVERLESS_DIRS: { dir: Dir; label: string }[] = [
  { dir: 4, label: '←' },
  { dir: 2, label: '↓' },
  { dir: 6, label: '→' },
  { dir: 8, label: '↑' },
]

const PAD_DIRS: { dir: Dir; label: string; cls: string }[] = [
  { dir: 8, label: '↑', cls: 'up' },
  { dir: 4, label: '←', cls: 'left' },
  { dir: 6, label: '→', cls: 'right' },
  { dir: 2, label: '↓', cls: 'down' },
]

function dirOn(current: Dir, want: Dir): boolean {
  if (current === 5) return false
  if (want === 4) return current === 4 || current === 1 || current === 7
  if (want === 6) return current === 6 || current === 3 || current === 9
  if (want === 2) return current === 2 || current === 1 || current === 3
  if (want === 8) return current === 8 || current === 7 || current === 9
  return current === want
}

function buttonOn(held: string[], id: string, chord?: string[], chordAny?: string[]): boolean {
  if (held.includes(id)) return true
  if (!chord?.length) return false
  return chord.every((c) => held.includes(c)) && (!chordAny?.length || chordAny.some((c) => held.includes(c)))
}

export function ControllerViz({
  dir,
  held,
  game,
  stealth,
  layout = 'leverless',
  scale = 'm',
  opacity = 85,
  showMacros = false,
  binds,
}: Props) {
  const [touchDir, setTouchDir] = useState<Dir | null>(null)
  const [touchBtn, setTouchBtn] = useState<string | null>(null)
  const liveDir = touchDir ?? dir
  const liveHeld = touchBtn ? [...held, touchBtn] : held
  const attacks = game.buttons
  const macros = game.macros

  const pressDir = (next: Dir) => ({
    onPointerDown: () => setTouchDir(next),
    onPointerUp: () => setTouchDir(null),
    onPointerLeave: () => setTouchDir(null),
  })
  const pressBtn = (id: string) => ({
    onPointerDown: () => setTouchBtn(id),
    onPointerUp: () => setTouchBtn(null),
    onPointerLeave: () => setTouchBtn(null),
  })

  if (layout === 'hidden') return null

  return (
    <section
      className={`viz compact viz-${layout} viz-scale-${scale}`}
      data-testid="controller-viz"
      data-layout={layout}
      style={{ opacity: opacity / 100 }}
    >
      {layout === 'mini' ? (
        <div className="viz-mini">
          <span className={liveDir !== 5 ? 'on' : ''}>{liveDir === 5 ? '·' : liveDir}</span>
          {attacks.slice(0, 6).map((b) => (
            <span key={b.id} className={buttonOn(liveHeld, b.id) ? 'on' : ''}>
              {b.short}
            </span>
          ))}
        </div>
      ) : (
        <div className="pad">
          {layout === 'stick' && (
            <div className={`stick-gate dir-${liveDir}`} data-testid="stick-gate" aria-hidden="true">
              <i className="stick-ball" />
            </div>
          )}
          {layout === 'pad' && (
            <div className="pad-shoulders">
              {['LB', 'LT', 'RB', 'RT'].map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
          )}
          {layout === 'pad' ? (
            <div className="dpad">
              {PAD_DIRS.map((d) => (
                <span key={d.dir} className={`cell ${d.cls} ${dirOn(liveDir, d.dir) ? 'on' : ''}`} {...pressDir(d.dir)}>
                  {d.label}
                </span>
              ))}
            </div>
          ) : layout === 'keyboard' ? (
            <div className="wasd">
              <span className={dirOn(liveDir, 8) ? 'on' : ''} {...pressDir(8)}>
                {keycapLabel(binds?.up === 'KeyW' || !binds ? 'KeyW' : binds.up)}
              </span>
              <span className={dirOn(liveDir, 4) ? 'on' : ''} {...pressDir(4)}>
                {keycapLabel(binds?.left ?? 'KeyA')}
              </span>
              <span className={dirOn(liveDir, 2) ? 'on' : ''} {...pressDir(2)}>
                {keycapLabel(binds?.down ?? 'KeyS')}
              </span>
              <span className={dirOn(liveDir, 6) ? 'on' : ''} {...pressDir(6)}>
                {keycapLabel(binds?.right ?? 'KeyD')}
              </span>
            </div>
          ) : layout === 'stick' ? null : (
            <div className="leverless-dirs">
              {LEVERLESS_DIRS.map((d) => (
                <span
                  key={d.dir}
                  className={`cell ${d.dir === 8 ? 'jump' : ''} ${dirOn(liveDir, d.dir) ? 'on' : ''}`}
                  {...pressDir(d.dir)}
                >
                  {d.label}
                </span>
              ))}
            </div>
          )}
          <div className={`attacks ${layout === 'stick' || layout === 'pad' ? 'cluster-curve' : ''}`}>
            <div className="row">
              {attacks.slice(0, Math.ceil(attacks.length / 2)).map((b) => (
                <span
                  key={b.id}
                  className={`atk ${buttonOn(liveHeld, b.id) ? 'on' : ''}`}
                  style={stealth ? undefined : { ['--pip' as string]: b.color }}
                  {...pressBtn(b.id)}
                >
                  {layout === 'keyboard' ? keycapLabel(binds?.buttons[b.id]) : b.short}
                </span>
              ))}
            </div>
            <div className="row">
              {attacks.slice(Math.ceil(attacks.length / 2)).map((b) => (
                <span
                  key={b.id}
                  className={`atk ${buttonOn(liveHeld, b.id) ? 'on' : ''}`}
                  style={stealth ? undefined : { ['--pip' as string]: b.color }}
                  {...pressBtn(b.id)}
                >
                  {layout === 'keyboard' ? keycapLabel(binds?.buttons[b.id]) : b.short}
                </span>
              ))}
            </div>
            {layout !== 'keyboard' && (layout !== 'leverless' || showMacros) && macros.length > 0 && (
              <div className="row macros">
                {macros.slice(0, 4).map((b) => (
                  <span
                    key={b.id}
                    className={`atk macro ${buttonOn(liveHeld, b.id, b.chord, b.chordAny) ? 'on' : ''}`}
                    {...pressBtn(b.id)}
                  >
                    {b.short}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
