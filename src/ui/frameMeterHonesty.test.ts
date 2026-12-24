import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const srcRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const repoRoot = resolve(srcRoot, '..')

function walk(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) out.push(...walk(path))
    else out.push(path)
  }
  return out
}

describe('live frame meter honesty', () => {
  it('renders On Hit and On Block advantage pills instead of P1/P2 frame pairs', () => {
    const src = readFileSync(join(srcRoot, 'ui/FrameDataBar.tsx'), 'utf8')
    expect(src).toMatch(/advantagePillLabel\(/)
    expect(src).toMatch(/data-testid="frame-adv-hit"/)
    expect(src).toMatch(/data-testid="frame-adv-block"/)
    expect(src).not.toMatch(/\{p1Label\} \{parsed\.onHitLabel\}/)
    expect(src).not.toMatch(/\{p2Label\} \{parsed\.onBlockLabel\}/)
    expect(src).toMatch(/onHitDerived/)
    expect(src).toMatch(/derived/)
  })

  it('paints active meter cells and the legend swatch SF6 red instead of pink', () => {
    const css = readFileSync(join(srcRoot, 'index.css'), 'utf8')
    expect(css).toMatch(/\.meter-cell\.active\s*\{\s*background:\s*#ef4444/i)
    expect(css).toMatch(/\.meter-legend \.swatch\.active\s*\{\s*background:\s*#ef4444/i)
    expect(css).not.toMatch(/#EC4899/i)
  })

  it('deletes the dead FrameMeter component and leaves no remaining imports', () => {
    expect(existsSync(join(srcRoot, 'ui/FrameMeter.tsx'))).toBe(false)
    const files = walk(join(repoRoot, 'src')).filter((path) => /\.(ts|tsx|css)$/.test(path))
    const leftovers = files.filter((path) => {
      const text = readFileSync(path, 'utf8')
      return /from ['"].*FrameMeter['"]/.test(text) || /<FrameMeter[\s>]/.test(text)
    })
    expect(leftovers).toEqual([])
  })

  it('shows a derived badge on Move List and Move-Dex On Hit values', () => {
    const moveList = readFileSync(join(srcRoot, 'ui/MoveList.tsx'), 'utf8')
    const moveDex = readFileSync(join(srcRoot, 'ui/MoveDexPanel.tsx'), 'utf8')
    expect(moveList).toMatch(/onHitDerived/)
    expect(moveList).toMatch(/derived/)
    expect(moveDex).toMatch(/onHitDerived/)
    expect(moveDex).toMatch(/derived/)
  })

  it('sanitizes move notes on the load path so raw HTML cannot reach the UI', () => {
    const frameData = readFileSync(join(srcRoot, 'data/frameData.ts'), 'utf8')
    expect(frameData).toMatch(/stripMoveNotesHtml/)
  })
})
