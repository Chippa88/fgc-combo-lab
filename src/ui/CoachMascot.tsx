interface Props {
  src: string
  cleared: boolean
}

export function CoachMascot({ src, cleared }: Props) {
  return (
    <aside
      className={`coach-mascot ${cleared ? 'is-clear' : ''}`}
      data-testid="coach-mascot"
      aria-hidden={false}
    >
      <img src={src} alt="Coach mascot" width={64} height={64} />
      {cleared && (
        <span className="coach-stamp" data-testid="coach-clear-stamp">
          CLEAR
        </span>
      )}
    </aside>
  )
}
