import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../index.css'), 'utf8')

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '')
}

function rulesOutsideMedia(source: string): { selector: string; body: string; index: number }[] {
  const cleaned = stripComments(source)
  const rules: { selector: string; body: string; index: number }[] = []
  let i = 0
  while (i < cleaned.length) {
    const media = cleaned.indexOf('@media', i)
    const brace = cleaned.indexOf('{', i)
    if (brace === -1) break
    if (media !== -1 && media < brace) {
      const open = cleaned.indexOf('{', media)
      let depth = 0
      let j = open
      for (; j < cleaned.length; j += 1) {
        if (cleaned[j] === '{') depth += 1
        if (cleaned[j] === '}') {
          depth -= 1
          if (depth === 0) {
            j += 1
            break
          }
        }
      }
      i = j
      continue
    }
    const selector = cleaned.slice(i, brace).trim()
    let depth = 0
    let j = brace
    for (; j < cleaned.length; j += 1) {
      if (cleaned[j] === '{') depth += 1
      if (cleaned[j] === '}') {
        depth -= 1
        if (depth === 0) break
      }
    }
    rules.push({ selector, body: cleaned.slice(brace + 1, j), index: brace })
    i = j + 1
  }
  return rules
}

function lastMatching(selector: string): { selector: string; body: string; index: number } | undefined {
  return rulesOutsideMedia(css)
    .filter((rule) => rule.selector.split(',').map((part) => part.trim()).includes(selector))
    .at(-1)
}

describe('desktop training grid', () => {
  it('uses a two-column full-bleed training layout with no empty 210px rail', () => {
    const training = lastMatching('.layout.training-layout')
    expect(training, 'missing .layout.training-layout rule').toBeTruthy()
    expect(training!.body).toMatch(
      /grid-template-columns:\s*clamp\(200px,\s*15vw,\s*248px\)\s+minmax\(0,\s*1fr\)/,
    )
    expect(training!.body).not.toMatch(/210px/)
  })

  it('opens the Move List as a third in-flow desktop column', () => {
    const withMoves = lastMatching('.layout.training-layout.with-moves')
    expect(withMoves, 'missing .layout.training-layout.with-moves rule').toBeTruthy()
    expect(withMoves!.body).toMatch(
      /grid-template-columns:\s*clamp\(200px,\s*15vw,\s*248px\)\s+minmax\(0,\s*1fr\)\s+minmax\(280px,\s*320px\)/,
    )
  })

  it('keeps the Move List in normal flow on desktop instead of a fixed overlay', () => {
    const drawer = lastMatching('.layout.training-layout .move-drawer')
    expect(drawer, 'missing desktop .move-drawer flow rule').toBeTruthy()
    expect(drawer!.body).toMatch(/position:\s*(relative|static)/)
    expect(drawer!.body).not.toMatch(/position:\s*fixed/)
  })
})

describe('dex-layout cascade', () => {
  it('declares .layout.dex-layout after .layout so Move-Dex, Stats, and Profile stay full width', () => {
    const layout = lastMatching('.layout')
    const dex = lastMatching('.layout.dex-layout')
    expect(layout).toBeTruthy()
    expect(dex, 'missing .layout.dex-layout rule').toBeTruthy()
    expect(dex!.index).toBeGreaterThan(layout!.index)
    expect(dex!.body).toMatch(/grid-template-columns:\s*1fr/)
  })
})

describe('mobile clearance', () => {
  it('pads the app below the fixed bottom tab bar including the safe area', () => {
    expect(css).toMatch(
      /padding-bottom:\s*calc\([^)]*env\(safe-area-inset-bottom\)/,
    )
  })
})

describe('HUD theme and narrow layout guards', () => {
  it('keeps the control rail wrapping and the 1100px trial rail outside the stage', () => {
    expect(css).toMatch(/\.hud-control-rail/)
    expect(css).toMatch(/@media \(max-width: 1100px\)[\s\S]*training-viewport-shell[\s\S]*flex-direction:\s*column/)
    expect(css).toMatch(/@media \(max-width: 640px\)[\s\S]*\.top \{[\s\S]*flex-wrap:\s*wrap/)
  })
})
