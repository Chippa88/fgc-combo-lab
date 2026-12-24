import { prettyCode } from '../input/keyboard'
import { formatPadButton, formatPadSources, type PadLive } from '../input/gamepad'
import {
  PRESET_LABELS,
  type DirSlot,
  type GamepadBinds,
  type KeyboardBinds,
  type PresetId,
} from '../input/presets'
import type { GameDef, Leniency, SocdMode } from '../engine/types'
import { useLiveHud } from './useLiveHud'

interface Props {
  open: boolean
  game: GameDef
  preset: PresetId
  wasdUp: boolean
  socd: SocdMode
  leniency: Leniency
  audio: boolean
  streakGoal: 3 | 5 | 10
  keyboard: KeyboardBinds
  gamepad: GamepadBinds
  live?: PadLive
  capturing: string | null
  stealth: boolean
  onToggle: () => void
  onPreset: (preset: PresetId) => void
  onFightstick: () => void
  onWasdUp: (value: boolean) => void
  onSocd: (mode: SocdMode) => void
  onLeniency: (value: Leniency) => void
  onAudio: (value: boolean) => void
  onStreak: (value: 3 | 5 | 10) => void
  onListen: (slot: string) => void
  onClearKey: (slot: string) => void
  onClearPad: (slot: string) => void
  onReset: () => void
}

const DIR_ROWS: { slot: DirSlot | 'upAlt'; label: string; stealth: string }[] = [
  { slot: 'up', label: 'Up', stealth: 'Dir 1' },
  { slot: 'down', label: 'Down', stealth: 'Dir 2' },
  { slot: 'left', label: 'Left', stealth: 'Dir 3' },
  { slot: 'right', label: 'Right', stealth: 'Dir 4' },
  { slot: 'upAlt', label: 'Up alt', stealth: 'Dir 5' },
]

const SOCD_OPTIONS: { id: SocdMode; label: string; stealth: string }[] = [
  { id: 'neutral', label: 'CPT Neutral · L+R=N, U+D=N', stealth: 'Opposing = neutral' },
  { id: 'upPriority', label: 'Up Priority · U+D=U', stealth: 'Up wins' },
  { id: 'lastWin', label: 'Last Input Wins', stealth: 'Latest wins' },
]

export function InputConfigPanel(props: Props) {
  if (!props.open) return null
  return <InputConfigBody {...props} />
}

function InputConfigBody(props: Props) {
  const actions = [...props.game.buttons, ...props.game.macros]
  const listening = Boolean(props.capturing)
  const live = useLiveHud().padLive

  return (
    <div className="modal-backdrop" data-testid="input-config">
    <section
      className="config-dock open sheet"
    >
      <header className="config-bar">
        <button
          type="button"
          data-testid="config-toggle"
          className="on"
          onClick={props.onToggle}
        >
          {props.stealth ? 'Close map' : 'Close Controls'}
        </button>
        <div className="device-bar" data-testid="device-bar">
          <span data-testid="device-name">
            {live.name
              ? live.name
              : props.stealth
                ? 'No device'
                : 'No controller detected'}
          </span>
          <span className="live-inputs" data-testid="live-inputs">
            {live.pressed.length > 0 ? live.pressed.join(' · ') : 'Idle'}
          </span>
        </div>
      </header>

      {props.open && (
        <div className="config-body" data-testid="config-body">
          <p
            className={`listen-banner ${listening ? 'on' : ''}`}
            data-testid="listen-banner"
          >
            {listening
              ? 'Listening... Press any key or controller button (Esc to cancel)'
              : props.stealth
                ? 'Select a row, then press a key or device button.'
                : 'Click any action to remap it. Keyboard and controller binds are saved for this game only.'}
          </p>

          <div className="config-tools">
            <div>
              <h3>{props.stealth ? 'Layouts' : 'Presets'}</h3>
              <div className="seg">
                {(Object.keys(PRESET_LABELS) as PresetId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={props.preset === id ? 'on' : ''}
                    data-testid={`preset-${id}`}
                    onClick={() => props.onPreset(id)}
                  >
                    {props.stealth ? stealthPreset(id) : PRESET_LABELS[id]}
                  </button>
                ))}
                <button
                  type="button"
                  data-testid="preset-fightstick"
                  onClick={props.onFightstick}
                >
                  {props.stealth ? 'Pad defaults' : 'Standard Fightstick/Pad'}
                </button>
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  checked={props.wasdUp}
                  onChange={(e) => props.onWasdUp(e.target.checked)}
                />
                Extra Up on {props.preset === 'wasd' ? 'Space' : 'W'}
              </label>
            </div>

            <div>
              <h3>{props.stealth ? 'Opposing inputs' : 'SOCD cleaning'}</h3>
              <div className="seg">
                {SOCD_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`socd-${opt.id}`}
                    className={props.socd === opt.id ? 'on' : ''}
                    onClick={() => props.onSocd(opt.id)}
                  >
                    {props.stealth ? opt.stealth : opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bind-table" data-testid="bind-table">
            <div className="bind-head">
              <span>Action</span>
              <span>Keyboard</span>
              <span>{props.stealth ? 'Device' : 'Gamepad / Fightstick'}</span>
              <span />
            </div>
            {DIR_ROWS.map((row) => (
              <BindRow
                key={row.slot}
                slot={`dir:${row.slot}`}
                label={props.stealth ? row.stealth : row.label}
                keyboard={prettyCode(String(props.keyboard[row.slot] ?? ''))}
                gamepad={
                  row.slot === 'upAlt' ? '—' : formatPadSources(props.gamepad.dirs[row.slot])
                }
                capturing={props.capturing === `dir:${row.slot}`}
                padClearable={row.slot !== 'upAlt'}
                onListen={props.onListen}
                onClearKey={props.onClearKey}
                onClearPad={props.onClearPad}
              />
            ))}
            {actions.map((action, i) => (
              <BindRow
                key={action.id}
                slot={`btn:${action.id}`}
                label={props.stealth ? `Btn ${i + 1}` : action.label}
                keyboard={prettyCode(props.keyboard.buttons[action.id] ?? '')}
                gamepad={formatPadButton(props.gamepad.buttons[action.id])}
                capturing={props.capturing === `btn:${action.id}`}
                padClearable
                onListen={props.onListen}
                onClearKey={props.onClearKey}
                onClearPad={props.onClearPad}
              />
            ))}
          </div>

          <div className="config-foot">
            <button type="button" data-testid="reset-game-binds" onClick={props.onReset}>
              {props.stealth ? 'Reset binds' : 'Reset Game Binds'}
            </button>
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
              Cancel window
              <select
                value={props.leniency}
                data-testid="leniency-select"
                onChange={(e) => props.onLeniency(e.target.value as Leniency)}
              >
                <option value="strict">strict</option>
                <option value="standard">standard</option>
                <option value="relaxed">relaxed</option>
              </select>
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
          </div>
        </div>
      )}
    </section>
    </div>
  )
}

function BindRow(props: {
  slot: string
  label: string
  keyboard: string
  gamepad: string
  capturing: boolean
  padClearable: boolean
  onListen: (slot: string) => void
  onClearKey: (slot: string) => void
  onClearPad: (slot: string) => void
}) {
  return (
    <div className={`bind-row ${props.capturing ? 'capturing' : ''}`}>
      <button
        type="button"
        className="bind-listen"
        data-testid={`rebind-${props.slot}`}
        onClick={() => props.onListen(props.slot)}
      >
        <span>{props.label}</span>
        <b data-testid={`bind-key-${props.slot}`}>{props.keyboard}</b>
        <b data-testid={`bind-pad-${props.slot}`}>{props.gamepad}</b>
      </button>
      <div className="bind-clears">
        <button
          type="button"
          data-testid={`clear-key-${props.slot}`}
          onClick={() => props.onClearKey(props.slot)}
        >
          Clear key
        </button>
        {props.padClearable && (
          <button
            type="button"
            data-testid={`clear-pad-${props.slot}`}
            onClick={() => props.onClearPad(props.slot)}
          >
            Clear pad
          </button>
        )}
      </div>
    </div>
  )
}

function stealthPreset(id: PresetId): string {
  if (id === 'hitbox-numpad') return 'Layout A'
  if (id === 'wasd') return 'Layout B'
  return 'Layout C'
}
