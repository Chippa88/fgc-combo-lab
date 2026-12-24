#!/usr/bin/env node
/**
 * Deterministically strip raw Wavu wiki HTML from Tekken 8 move notes.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { stripMoveNotesHtml } from './strip-move-notes.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIR = path.join(ROOT, 'public', 'data', 'tekken8')

const files = (await readdir(DIR)).filter((name) => name.endsWith('.json') && name !== 'roster.json').sort()
let moves = 0
let rewritten = 0

for (const file of files) {
  const full = path.join(DIR, file)
  const data = JSON.parse(await readFile(full, 'utf8'))
  for (const move of data.moves ?? []) {
    moves += 1
    const next = stripMoveNotesHtml(move.notes)
    if (next !== move.notes) {
      move.notes = next
      rewritten += 1
    }
  }
  await writeFile(full, `${JSON.stringify(data, null, 2)}\n`)
}

console.log(`Stripped Tekken 8 notes in ${files.length} files (${rewritten}/${moves} moves rewritten).`)
