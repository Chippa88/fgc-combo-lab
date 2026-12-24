export type AdvantageKind = 'hit' | 'block'

export function formatAdvantageValue(label: string | null | undefined): string {
  if (label == null) return '—'
  const text = String(label).trim()
  if (!text || text === '-' || text === '—') return '—'
  const match = text.match(/^([+-]?)(\d+)(.*)$/)
  if (!match) return text
  const magnitude = Number(match[2])
  if (!Number.isFinite(magnitude)) return text
  const signed = match[1] === '-' ? -magnitude : magnitude
  const rest = match[3] ?? ''
  if (signed > 0) return `+${signed}${rest}`
  return `${signed}${rest}`
}

export function advantagePillLabel(
  kind: AdvantageKind,
  value: string | null | undefined,
  stealth = false,
): string {
  const prefix = stealth ? (kind === 'hit' ? 'Hit' : 'Block') : kind === 'hit' ? 'On Hit' : 'On Block'
  return `${prefix} ${formatAdvantageValue(value)}`
}
