import type { HitConfirmFlash } from '../engine/hitConfirm'
import { hitConfirmAccuracy, type HitConfirmStats } from '../engine/hitConfirm'
import { PRACTICE_SPEEDS, practiceSpeedBadge, type PracticeSpeed } from '../engine/practiceSpeed'
import type { ProLabSettings, SideStreaks } from '../storage/proLab'

interface Props {
  stealth: boolean
  settings: ProLabSettings
  rehearsal: boolean
  hitFlash: HitConfirmFlash | null
  hitStats: HitConfirmStats
  sideStreaks: SideStreaks
  timingDeltaLabel: string | null
  onChange: (next: ProLabSettings) => void
  onPlayRhythm: () => void
}

export function ProLabBar({
  stealth,
  settings,
  rehearsal,
  hitFlash,
  hitStats,
  sideStreaks,
  timingDeltaLabel,
  onChange,
  onPlayRhythm,
}: Props) {
  const badge = practiceSpeedBadge(settings.practiceSpeed)
  return (
    <div className="pro-lab hud-control-rail" data-testid="pro-lab-bar">
      <div className="seg">
        <button
          type="button"
          data-testid="side-p1"
          className={settings.side === 'p1' ? 'on' : ''}
          onClick={() => onChange({ ...settings, side: 'p1' })}
        >
          {stealth ? 'Side A' : 'P1'}
        </button>
        <button
          type="button"
          data-testid="side-p2"
          className={settings.side === 'p2' ? 'on' : ''}
          onClick={() => onChange({ ...settings, side: 'p2' })}
        >
          {stealth ? 'Side B' : 'P2'}
        </button>
        {rehearsal && (
          <button
            type="button"
            data-testid="alternate-sides"
            className={settings.alternateSides ? 'on' : ''}
            onClick={() => onChange({ ...settings, alternateSides: !settings.alternateSides })}
          >
            {stealth ? 'Flip sides' : 'Alternate Sides (10-in-a-row Both Sides)'}
          </button>
        )}
      </div>
      <div className="seg" data-testid="practice-speed">
        {PRACTICE_SPEEDS.map((speed) => (
          <button
            key={speed}
            type="button"
            data-testid={`speed-${speed}`}
            className={settings.practiceSpeed === speed ? 'on' : ''}
            onClick={() => onChange({ ...settings, practiceSpeed: speed as PracticeSpeed })}
          >
            {speed}%
          </button>
        ))}
      </div>
      <button
        type="button"
        data-testid="play-rhythm"
        className={`arcade-btn ${settings.rhythm ? 'on' : ''}`}
        onClick={() => {
          onChange({ ...settings, rhythm: true })
          onPlayRhythm()
        }}
      >
        {stealth ? 'Count-in' : 'Play Rhythm'}
      </button>
      <button
        type="button"
        data-testid="hit-confirm-toggle"
        className={`arcade-btn ${settings.hitConfirm ? 'on' : ''}`}
        onClick={() => onChange({ ...settings, hitConfirm: !settings.hitConfirm })}
      >
        {stealth ? 'Confirm drill' : 'Hit-Confirm Drill'}
      </button>
      {badge && (
        <span className="practice-badge" data-testid="practice-speed-badge">
          {stealth ? `Tempo ${settings.practiceSpeed}%` : badge}
        </span>
      )}
      {timingDeltaLabel && (
        <span className="timing-delta" data-testid="timing-delta">
          {timingDeltaLabel}
        </span>
      )}
      {settings.hitConfirm && hitFlash && (
        <span
          className={`hit-flash ${hitFlash}`}
          data-testid="hit-confirm-flash"
        >
          {hitFlash === 'hit' ? (stealth ? 'CONNECT' : 'HIT') : stealth ? 'GUARD' : 'BLOCK'}
        </span>
      )}
      {settings.hitConfirm && (
        <span data-testid="hit-confirm-accuracy">
          {stealth ? 'Confirm' : 'Hit-Confirm Accuracy'} {hitConfirmAccuracy(hitStats)}%
        </span>
      )}
      {settings.alternateSides && (
        <span data-testid="side-streaks">
          {stealth ? 'A' : 'P1'} {sideStreaks.p1} · {stealth ? 'B' : 'P2'} {sideStreaks.p2}
        </span>
      )}
    </div>
  )
}
