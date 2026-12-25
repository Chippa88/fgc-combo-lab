import { HUD_ASSET_FILES, hudAssetUrl } from '../stage/assetCatalog'

interface Props {
  src: string
  cleared: boolean
}

export function CoachMascot({ src, cleared }: Props) {
  return (
    <aside
      className={`coach-mascot hud-decorative-asset ${cleared ? 'is-clear' : ''}`}
      data-testid="coach-mascot"
      aria-hidden={false}
    >
      <img src={src} alt="Coach mascot" width={64} height={64} />
      {cleared && (
        <img
          className="hud-clear-stamp hud-decorative-asset"
          data-testid="coach-clear-stamp"
          src={hudAssetUrl(HUD_ASSET_FILES.clearStamp)}
          alt="Clear"
        />
      )}
    </aside>
  )
}
