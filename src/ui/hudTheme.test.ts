import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const theme = readFileSync(resolve(ROOT, 'src/styles/hud-theme.css'), 'utf8')
const chrome = readFileSync(resolve(ROOT, 'src/ui/hudChrome.css'), 'utf8')

describe('Section 8.2 HUD theme', () => {
  it('ships 2-layer chamfer wrappers, skew step-downs, and stealth flattening', () => {
    expect(theme).toMatch(/\.hud-chamfer \{/)
    expect(theme).toMatch(/\.hud-chamfer-inner \{/)
    expect(theme).toMatch(/\.hud-skew-row \{[\s\S]*overflow-x:\s*clip/)
    expect(theme).toMatch(/--hud-skew:\s*-12deg/)
    expect(theme).toMatch(/@media \(max-width: 900px\)[\s\S]*--hud-skew:\s*-6deg/)
    expect(theme).toMatch(/@media \(max-width: 640px\)[\s\S]*--hud-skew:\s*0deg/)
    expect(theme).toMatch(/\[data-display-mode="stealth"\]/)
    expect(theme).toMatch(/\.hud-decorative-asset/)
    expect(theme).toMatch(/\.hud-control-rail \{[\s\S]*flex-wrap:\s*wrap/)
  })

  it('removes live backdrop blur over the 60 Hz canvas', () => {
    expect(chrome).not.toMatch(/backdrop-filter:\s*blur/)
    expect(theme).toMatch(/rgba\(7, 9, 15, 0\.88\)/)
  })
})
