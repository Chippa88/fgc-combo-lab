import {
  DISPLAY_TOGGLES,
  DEFAULT_DISPLAY,
  type DisplaySettings,
} from '../storage/display'
import {
  GRAPHICS_PRESETS,
  type ComfortSettings,
  type GraphicsSettings,
} from '../storage/graphics'

interface Props {
  open: boolean
  settings: DisplaySettings
  stealth: boolean
  mascotEnabled: boolean
  graphics: GraphicsSettings
  comfort: ComfortSettings
  onToggleOpen: () => void
  onChange: (next: DisplaySettings) => void
  onMascotChange: (enabled: boolean) => void
  onGraphicsChange: (next: GraphicsSettings) => void
  onComfortChange: (next: ComfortSettings) => void
}

export function DisplaySettingsPanel({
  open,
  settings,
  stealth,
  mascotEnabled,
  graphics,
  comfort,
  onToggleOpen,
  onChange,
  onMascotChange,
  onGraphicsChange,
  onComfortChange,
}: Props) {
  return (
    <div className="display-wrap">
      <button
        type="button"
        data-testid="display-settings-open"
        className={open ? 'on' : ''}
        onClick={onToggleOpen}
      >
        {stealth ? 'View' : 'Display'}
      </button>
      {open && (
        <div className="display-pop" data-testid="display-settings">
          <header>
            <strong>{stealth ? 'Visible panels' : 'Practice Mode Display'}</strong>
            <button
              type="button"
              data-testid="display-reset"
              onClick={() => onChange({ ...DEFAULT_DISPLAY })}
            >
              {stealth ? 'Reset' : 'Reset Defaults'}
            </button>
          </header>
          <ul>
            {DISPLAY_TOGGLES.map((item) => (
              <li key={item.key}>
                <label>
                  <input
                    type="checkbox"
                    data-testid={`display-${item.key}`}
                    checked={Boolean(settings[item.key])}
                    onChange={(e) =>
                      onChange({ ...settings, [item.key]: e.target.checked } as DisplaySettings)
                    }
                  />
                  {stealth ? item.stealth : item.label}
                </label>
              </li>
            ))}
          </ul>
          {!stealth && (
            <label className="check-row">
              <input
                type="checkbox"
                data-testid="display-mascot"
                checked={mascotEnabled}
                onChange={(e) => onMascotChange(e.target.checked)}
              />
              Coach Mascot
            </label>
          )}
          <div className="seg" style={{ marginTop: 8 }} data-testid="graphics-preset">
            {GRAPHICS_PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                data-testid={`graphics-${item.id}`}
                className={graphics.preset === item.id ? 'on' : ''}
                onClick={() => onGraphicsChange({ preset: item.id })}
              >
                {stealth ? item.stealth : item.label}
              </button>
            ))}
          </div>
          <label className="check-row">
            <input
              type="checkbox"
              data-testid="comfort-skip-intro"
              checked={comfort.skipIntro}
              onChange={(e) => onComfortChange({ ...comfort, skipIntro: e.target.checked })}
            />
            {stealth ? 'Skip boot' : 'Skip intro'}
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              data-testid="comfort-reduced-motion"
              checked={comfort.reducedMotion}
              onChange={(e) => onComfortChange({ ...comfort, reducedMotion: e.target.checked })}
            />
            {stealth ? 'Quiet motion' : 'Reduced motion'}
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              data-testid="comfort-mute"
              checked={comfort.mute}
              onChange={(e) => onComfortChange({ ...comfort, mute: e.target.checked })}
            />
            {stealth ? 'Silent' : 'Mute'}
          </label>
          <div className="seg" style={{ marginTop: 8 }} data-testid="cutin-mode">
            <button
              type="button"
              data-testid="cutin-full"
              className={settings.cutInMode === 'full' ? 'on' : ''}
              onClick={() => onChange({ ...settings, cutInMode: 'full' })}
            >
              {stealth ? 'Full flash' : 'Full Cut-In'}
            </button>
            <button
              type="button"
              data-testid="cutin-fast"
              className={settings.cutInMode === 'fast' ? 'on' : ''}
              onClick={() => onChange({ ...settings, cutInMode: 'fast' })}
            >
              {stealth ? 'Short flash' : 'Fast 12f Flash'}
            </button>
            <button
              type="button"
              data-testid="cutin-stealth"
              className={settings.cutInMode === 'stealth' ? 'on' : ''}
              onClick={() => onChange({ ...settings, cutInMode: 'stealth' })}
            >
              {stealth ? 'No portrait' : 'Stealth Mode'}
            </button>
          </div>
          <div className="seg" style={{ marginTop: 8 }}>
            <button
              type="button"
              data-testid="notation-arrows"
              className={settings.notationStyle === 'arrows' ? 'on' : ''}
              onClick={() => onChange({ ...settings, notationStyle: 'arrows' })}
            >
              {stealth ? 'Marks' : 'Arrows'}
            </button>
            <button
              type="button"
              data-testid="notation-leverless"
              className={settings.notationStyle === 'leverless' ? 'on' : ''}
              onClick={() => onChange({ ...settings, notationStyle: 'leverless' })}
            >
              {stealth ? 'Pads' : 'Hitbox'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
