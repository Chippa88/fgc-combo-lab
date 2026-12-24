import type { GradeResult } from '../engine/grading'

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
      className={`grade-badge ${perfect ? 'perfect' : 'clear'} ${perfect && hitspark && !stealth ? 'hitspark' : ''}`}
      data-testid="grade-badge"
      data-grade={grade.grade}
    >
      <strong data-testid="grade-label">
        {stealth ? (perfect ? 'Mark 2' : 'Mark 1') : grade.label}
      </strong>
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
