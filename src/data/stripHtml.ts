const NAMED_ENTITIES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
}

function decodeHtmlEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (full, body: string) => {
    if (body[0] === '#') {
      const hex = body[1] === 'x' || body[1] === 'X'
      const code = hex ? Number.parseInt(body.slice(2), 16) : Number.parseInt(body.slice(1), 10)
      return Number.isFinite(code) ? String.fromCodePoint(code) : full
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? full
  })
}

function hasHtmlMarkup(text: string): boolean {
  return /<\/?[a-zA-Z][^>]*>/.test(text) || /&[a-zA-Z#0-9]+;/.test(text)
}

export function stripMoveNotesHtml(value: string | null | undefined): string | null {
  if (value == null) return null
  const raw = String(value)
  if (!raw.trim() || raw.trim() === '*') return null
  if (!hasHtmlMarkup(raw)) return raw.trim()

  let text = decodeHtmlEntities(raw)
  text = text.replace(/<br\s*\/?>/gi, ' · ')
  text = text.replace(/<\/(p|div|li|ul|ol|h[1-6]|span)>/gi, ' · ')
  text = text.replace(/<[^>]+>/g, ' ')
  text = decodeHtmlEntities(text)

  const items = text
    .split(/\s*·\s*/)
    .flatMap((chunk) => chunk.split(/(?:^|\s)\*\s+/))
    .map((part) => part.replace(/\s+/g, ' ').replace(/^\*+|\*+$/g, '').trim())
    .filter((part) => part && part !== '*')

  return items.length ? items.join(' · ') : null
}
