import type { GradeResult } from '../engine/grading'
import { HUD_ASSET_FILES, hudAssetUrl } from '../stage/assetCatalog'

interface Props {
  grade: GradeResult | null
  stealth: boolean
  hitspark: boolean
}

export function GradeBadge({ grade, stealth, hitspark }: Props) {
  if (!grade) return null
  const perfect = grade.grade === 'perfect'
  return (
    <div
      className={`grade-badge ${perfect ? 'perfect' : 'clear'} ${hitspark && !stealth ? (perfect ? 'hitspark' : 'sweep') : ''}`}
      data-testid="grade-badge"
      data-grade={grade.grade}
    >
      <strong data-testid="grade-label">
        {stealth ? (perfect ? 'Mark 2' : 'Mark 1') : grade.label}
      </strong>
      {!stealth && (
        <img
          className="hud-clear-stamp hud-decorative-asset"
          data-testid="grade-clear-stamp"
          src={hudAssetUrl(HUD_ASSET_FILES.clearStamp)}
          alt=""
        />
      )}
      {perfect && hitspark && !stealth && (
        <svg className="electric-burst" viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="32,2 38,22 60,16 44,32 60,48 38,42 32,62 26,42 4,48 20,32 4,16 26,22" />
        </svg>
      )}
      <span data-testid="grade-diagnostic">
        {stealth
          ? perfect
            ? 'Clean sequence'
            : grade.diagnostic.replace('★ CONNECTED', 'Mark 1').replace('★★ JUST FRAME', 'Mark 2')
          : grade.diagnostic}
      </span>
    </div>
  )
}
