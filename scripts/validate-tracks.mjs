import fs from 'node:fs'
import path from 'node:path'

function normalize(value) {
  return String(value)
    .toLowerCase()
    .replace(/&gt;/g, '>')
    .replace(/&#0?39;/g, "'")
    .replace(/\$\{justframe\}/g, '')
    .replace(/[^a-z0-9+~,.:[\]()!/-]+/g, '')
}

function loadMoves(game, id) {
  const file = path.join('public/data', game, `${id}.json`)
  if (!fs.existsSync(file)) return null
  return JSON.parse(fs.readFileSync(file, 'utf8')).moves
}

function findMove(moves, hint) {
  const wantNote = normalize(hint.notation)
  const exactNote = moves.find((m) => normalize(m.notation) === wantNote)
  if (exactNote) return exactNote
  if (hint.name) {
    const wantName = hint.name.toLowerCase()
    return moves.find((m) => m.name.toLowerCase() === wantName)
  }
  return undefined
}

function extractHints(source) {
  const hints = []
  const re = /hint\(\s*'[^']+'\s*,\s*'((?:\\'|[^'])*)'\s*(?:,\s*'((?:\\'|[^'])*)')?\s*\)/g
  let match
  while ((match = re.exec(source))) {
    hints.push({
      notation: match[1].replace(/\\'/g, "'"),
      name: match[2] ? match[2].replace(/\\'/g, "'") : undefined,
    })
  }
  return hints
}

function extractEntries(source, kind) {
  const entries = []
  if (kind === 'bnb') {
    const re = /track\(\s*'([^']+)'\s*,\s*\d+\s*,\s*'([^']+)'[\s\S]*?\[([\s\S]*?)\]\s*,?\s*\)/g
    let match
    while ((match = re.exec(source))) {
      entries.push({ gameId: match[1], characterId: match[2], hints: extractHints(match[3]) })
    }
  } else {
    const re = /legend\(\s*'([^']+)'\s*,\s*'[^']+'\s*,\s*'([^']+)'[\s\S]*?\[([\s\S]*?)\]\s*,?\s*\)/g
    let match
    while ((match = re.exec(source))) {
      entries.push({ gameId: match[1], characterId: match[2], hints: extractHints(match[3]) })
    }
  }
  return entries
}

const bnb = extractEntries(fs.readFileSync('src/data/bnbTracks.ts', 'utf8'), 'bnb')
const legendary = extractEntries(fs.readFileSync('src/data/legendaryTracks.ts', 'utf8'), 'legendary')

let missing = 0
let checked = 0
for (const entry of [...bnb, ...legendary]) {
  const moves = loadMoves(entry.gameId, entry.characterId)
  if (!moves) {
    console.error(`MISSING FILE ${entry.gameId}/${entry.characterId}`)
    missing += 1
    continue
  }
  for (const hint of entry.hints) {
    checked += 1
    if (!findMove(moves, hint)) {
      missing += 1
      console.error(`UNRESOLVED ${entry.gameId}/${entry.characterId}: ${hint.notation} :: ${hint.name ?? ''}`)
    }
  }
}

console.log(`Checked ${bnb.length} BnB tracks and ${legendary.length} legendary trials, ${checked} hints.`)
if (bnb.length !== 120) {
  console.error(`Expected 120 BnB tracks, found ${bnb.length}`)
  missing += 1
}
if (missing) {
  console.error(`${missing} unresolved hints`)
  process.exit(1)
}
console.log('All track hints resolved against wiki move data.')
