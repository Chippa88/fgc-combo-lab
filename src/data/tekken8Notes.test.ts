import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { CharacterMovesFile } from './frameData'

const root = join(dirname(fileURLToPath(import.meta.url)), '../../public/data/tekken8')
const HTML_TAG = /<\/?[a-zA-Z][^>]*>/

describe('Tekken 8 move notes', () => {
  it('strips raw wiki HTML from every Tekken 8 character JSON notes field', () => {
    const files = readdirSync(root).filter((name) => name.endsWith('.json') && name !== 'roster.json')
    expect(files.length).toBeGreaterThan(30)

    const offenders: string[] = []
    let htmlNotes = 0
    let moves = 0
    for (const file of files) {
      const data = JSON.parse(readFileSync(join(root, file), 'utf8')) as CharacterMovesFile
      for (const move of data.moves) {
        moves += 1
        const notes = move.notes ?? ''
        if (HTML_TAG.test(notes) || /<div|<ul|<li/i.test(notes)) {
          htmlNotes += 1
          if (offenders.length < 8) offenders.push(`${file}:${move.id}:${notes.slice(0, 80)}`)
        }
      }
    }

    expect(moves).toBeGreaterThan(5000)
    expect(htmlNotes, offenders.join('\n')).toBe(0)
  })
})
