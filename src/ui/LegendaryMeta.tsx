import type { TrialDef } from '../engine/types'
import { youtubeSearchUrl } from '../data/trackTypes'

interface Props {
  trial: TrialDef
  stealth: boolean
}

export function LegendaryMeta({ trial, stealth }: Props) {
  if (trial.trackKind !== 'legendary') return null
  const href = trial.youtubeQuery ? youtubeSearchUrl(trial.youtubeQuery) : null
  return (
    <div className="legendary-meta" data-testid="legendary-meta">
      <div className="tier-row">
        <span className={`tier tier-${(trial.legendaryTier ?? 'Master').toLowerCase()}`} data-testid="legendary-tier">
          {stealth
            ? trial.legendaryTier === 'Master'
              ? 'Tier 1'
              : trial.legendaryTier === 'Legendary'
                ? 'Tier 2'
                : 'Tier 3'
            : `Difficulty · ${trial.legendaryTier}`}
        </span>
        {trial.wikiSource && <em>{trial.wikiSource}</em>}
      </div>
      {trial.originNote && (
        <p data-testid="legendary-origin">
          <strong>{stealth ? 'Note' : 'Origin / Pro Tech'}: </strong>
          {trial.originNote}
        </p>
      )}
      {href && (
        <a
          className="yt-ref"
          data-testid="youtube-reference"
          href={href}
          target="_blank"
          rel="noreferrer"
        >
          {stealth ? 'Watch reference' : 'Watch Reference on YouTube'}
        </a>
      )}
    </div>
  )
}
