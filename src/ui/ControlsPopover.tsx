import {
  VISUALIZER_LAYOUTS,
  type VisualizerSettings,
} from '../storage/visualizer'

interface Props {
  open: boolean
  stealth: boolean
  settings: VisualizerSettings
  onChange: (next: VisualizerSettings) => void
  onOpenMap: () => void
}

export function ControlsPopover({ open, stealth, settings, onChange, onOpenMap }: Props) {
  if (!open) return null
  return (
    <div className="controls-pop" data-testid="controls-popover">
      <header>
        <strong>{stealth ? 'Input plate' : 'Live Inputs'}</strong>
        <button type="button" data-testid="controls-open-map" onClick={onOpenMap}>
          {stealth ? 'Map' : 'Input Map'}
        </button>
      </header>
      <div className="seg" data-testid="visualizer-layout">
        {VISUALIZER_LAYOUTS.map((item) => (
          <button
            key={item.id}
            type="button"
            data-testid={`layout-${item.id}`}
            className={settings.layout === item.id ? 'on' : ''}
            onClick={() => onChange({ ...settings, layout: item.id })}
          >
            {stealth ? item.stealth : item.label}
          </button>
        ))}
      </div>
      <div className="controls-pop-row">
        <span>{stealth ? 'Size' : 'Scale'}</span>
        <div className="seg">
          {(['s', 'm', 'l'] as const).map((scale) => (
            <button
              key={scale}
              type="button"
              data-testid={`viz-scale-${scale}`}
              className={settings.scale === scale ? 'on' : ''}
              onClick={() => onChange({ ...settings, scale })}
            >
              {scale.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      <div className="controls-pop-row">
        <span>{stealth ? 'Fade' : 'Opacity'}</span>
        <div className="seg">
          {([60, 85, 100] as const).map((opacity) => (
            <button
              key={opacity}
              type="button"
              data-testid={`viz-opacity-${opacity}`}
              className={settings.opacity === opacity ? 'on' : ''}
              onClick={() => onChange({ ...settings, opacity })}
            >
              {opacity}%
            </button>
          ))}
        </div>
      </div>
      {settings.layout === 'leverless' && (
        <label className="controls-pop-row">
          Show macro buttons
          <input type="checkbox" data-testid="viz-macros" checked={settings.showMacros}
            onChange={event => onChange({ ...settings, showMacros: event.target.checked })} />
        </label>
      )}
      <div className="controls-pop-row">
        <span>{stealth ? 'Place' : 'Placement'}</span>
        <div className="seg">
          <button
            type="button"
            data-testid="viz-place-stage"
            className={settings.placement === 'stage' ? 'on' : ''}
            onClick={() => onChange({ ...settings, placement: 'stage' })}
          >
            {stealth ? 'Stage' : 'Stage Lower-Left'}
          </button>
          <button
            type="button"
            data-testid="viz-place-dock"
            className={settings.placement === 'dock' ? 'on' : ''}
            onClick={() => onChange({ ...settings, placement: 'dock' })}
          >
            {stealth ? 'Dock' : 'Dock Below Stage'}
          </button>
        </div>
      </div>
    </div>
  )
}
