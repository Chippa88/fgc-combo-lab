import { prettyCode } from '../input/keyboard'
import { padButtonName } from '../input/gamepad'
import { PRESET_LABELS, type GamepadBinds, type KeyboardBinds, type PresetId } from '../input/presets'
import type { GameDef, Leniency, SocdMode } from '../engine/types'

interface Props {
  game: GameDef
  preset: PresetId
  wasdUp: boolean
  socd: SocdMode
  leniency: Leniency
  audio: boolean
  streakGoal: 3 | 5 | 10
  keyboard: KeyboardBinds
  gamepad: GamepadBinds
  padName: string | null
  capturing: string | null
  onPreset: (preset: PresetId) => void
  onWasdUp: (value: boolean) => void
  onSocd: (mode: SocdMode) => void
  onLeniency: (value: Leniency) => void
  onAudio: (value: boolean) => void
  onStreak: (value: 3 | 5 | 10) => void
  onCaptureKey: (slot: string) => void
  onCapturePad: (slot: string) => void
  onClose: () => void
}

export function SettingsPanel(props: Props) {
  const dirs: { slot: keyof KeyboardBinds; label: string }[] = [
    { slot: 'left', label: 'Left' },
    { slot: 'down', label: 'Down' },
    { slot: 'right', label: 'Right' },
    { slot: 'up', label: 'Up' },
    { slot: 'upAlt', label: 'Up alt' },
  ]
  const actions = [...props.game.buttons, ...props.game.macros]

  return (
    <div className="modal" data-testid="settings-panel">
      <div className="sheet">
        <header>
          <h2>Controls & timing</h2>
          <button type="button" onClick={props.onClose} data-testid="settings-close">
            Close
          </button>
        </header>

        <section>
          <h3>Keyboard preset</h3>
          <div className="seg">
            {(Object.keys(PRESET_LABELS) as PresetId[]).map((id) => (
              <button
                key={id}
                type="button"
                className={props.preset === id ? 'on' : ''}
                data-testid={`preset-${id}`}
                onClick={() => props.onPreset(id)}
              >
                {PRESET_LABELS[id]}
              </button>
            ))}
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={props.wasdUp}
              onChange={(e) => props.onWasdUp(e.target.checked)}
            />
            Extra Up on {props.preset === 'wasd' ? 'Space' : 'W'}
          </label>
        </section>

        <section>
          <h3>SOCD cleaning</h3>
          <div className="seg">
            {(
              [
                ['neutral', 'Neutral (SF6)'],
                ['lastWin', 'Last input wins'],
                ['upPriority', 'Up priority'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={props.socd === id ? 'on' : ''}
                onClick={() => props.onSocd(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3>Cancel leniency</h3>
          <div className="seg">
            {(['strict', 'standard', 'relaxed'] as const).map((id) => (
              <button
                key={id}
                type="button"
                className={props.leniency === id ? 'on' : ''}
                data-testid={`leniency-${id}`}
                onClick={() => props.onLeniency(id)}
              >
                {id}
              </button>
            ))}
          </div>
        </section>

        <section className="rowline">
          <label className="check">
            <input
              type="checkbox"
              checked={props.audio}
              onChange={(e) => props.onAudio(e.target.checked)}
              data-testid="audio-toggle"
            />
            Subtle confirm audio
          </label>
          <label>
            Streak goal
            <select
              value={props.streakGoal}
              onChange={(e) => props.onStreak(Number(e.target.value) as 3 | 5 | 10)}
            >
              <option value={3}>3x</option>
              <option value={5}>5x</option>
              <option value={10}>10x</option>
            </select>
          </label>
        </section>

        <section>
          <h3>Keyboard binds</h3>
          <p className="hint">Click a bind, then press a key.</p>
          <div className="binds">
            {dirs.map((d) => (
              <button
                key={d.slot}
                type="button"
                data-testid={`rebind-${d.slot}`}
                className={props.capturing === d.slot ? 'capturing' : ''}
                onClick={() => props.onCaptureKey(d.slot)}
              >
                <span>{d.label}</span>
                <b>{prettyCode(String(props.keyboard[d.slot] ?? ''))}</b>
              </button>
            ))}
            {actions.map((a) => (
              <button
                key={a.id}
                type="button"
                data-testid={`rebind-${a.id}`}
                className={props.capturing === `btn:${a.id}` ? 'capturing' : ''}
                onClick={() => props.onCaptureKey(`btn:${a.id}`)}
              >
                <span>{a.short}</span>
                <b>{prettyCode(props.keyboard.buttons[a.id] ?? '')}</b>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3>Gamepad {props.padName ? `· ${props.padName}` : '· none detected'}</h3>
          <div className="binds">
            {actions.map((a) => (
              <button
                key={a.id}
                type="button"
                data-testid={`rebind-pad-${a.id}`}
                className={props.capturing === `pad:${a.id}` ? 'capturing' : ''}
                onClick={() => props.onCapturePad(`pad:${a.id}`)}
              >
                <span>{a.short}</span>
                <b>{padButtonName(props.gamepad.buttons[a.id] ?? -1)}</b>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
