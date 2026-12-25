import {
  DISPLAY_TOGGLES,
  DEFAULT_DISPLAY,
  type DisplaySettings,
} from '../storage/display'

interface Props {
  open: boolean
  settings: DisplaySettings
  stealth: boolean
  mascotEnabled: boolean
  onToggleOpen: () => void
  onChange: (next: DisplaySettings) => void
  onMascotChange: (enabled: boolean) => void
  onOpenConfig?: () => void
}

export function DisplaySettingsPanel({
  open,
  settings,
  stealth,
  mascotEnabled,
  onToggleOpen,
  onChange,
  onMascotChange,
  onOpenConfig,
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
          {onOpenConfig && (
            <button
              type="button"
              data-testid="display-open-config"
              onClick={onOpenConfig}
              style={{ marginTop: 8 }}
            >
              {stealth ? 'Input map' : 'Controller & Input Map'}
            </button>
          )}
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
