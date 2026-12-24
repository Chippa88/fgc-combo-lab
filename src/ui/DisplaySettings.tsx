import {
  DISPLAY_TOGGLES,
  DEFAULT_DISPLAY,
  type DisplaySettings,
} from '../storage/display'

interface Props {
  open: boolean
  settings: DisplaySettings
  stealth: boolean
  onToggleOpen: () => void
  onChange: (next: DisplaySettings) => void
}

export function DisplaySettingsPanel({
  open,
  settings,
  stealth,
  onToggleOpen,
  onChange,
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
                    checked={settings[item.key]}
                    onChange={(e) =>
                      onChange({ ...settings, [item.key]: e.target.checked })
                    }
                  />
                  {stealth ? item.stealth : item.label}
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
