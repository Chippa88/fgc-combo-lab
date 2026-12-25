import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const viteConfig = readFileSync(resolve(ROOT, 'vite.config.ts'), 'utf8')
const indexHtml = readFileSync(resolve(ROOT, 'index.html'), 'utf8')

describe('offline-first PWA config', () => {
  it('registers vite-plugin-pwa with autoUpdate and a GitHub Pages-safe base', () => {
    expect(viteConfig).toMatch(/vite-plugin-pwa/)
    expect(viteConfig).toMatch(/registerType:\s*'autoUpdate'/)
    expect(viteConfig).toMatch(/name:\s*'FGC Combo Lab'/)
    expect(viteConfig).toMatch(/short_name:\s*'Combo Lab'/)
    expect(viteConfig).toMatch(/display:\s*'standalone'/)
    expect(viteConfig).toMatch(/orientation:\s*'any'/)
    expect(viteConfig).toMatch(/theme_color:\s*'#0B0C10'/)
    expect(viteConfig).toMatch(/maxEntries:\s*600/)
    expect(viteConfig).toMatch(/CacheFirst|StaleWhileRevalidate/)
    expect(viteConfig).toMatch(/data/)
  })

  it('keeps the document theme color aligned with the dark arcade shell', () => {
    expect(indexHtml).toMatch(/theme-color" content="#0B0C10"/)
  })

  it('self-hosts latin HUD fonts and caches woff2 without Google Fonts CDN calls', () => {
    const main = readFileSync(resolve(ROOT, 'src/main.tsx'), 'utf8')
    expect(indexHtml).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/)
    expect(viteConfig).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/)
    expect(viteConfig).toMatch(/woff2/)
    expect(main).toMatch(/@fontsource\/chakra-petch\/latin-600\.css/)
    expect(main).toMatch(/@fontsource\/chakra-petch\/latin-700\.css/)
    expect(main).toMatch(/@fontsource\/jetbrains-mono\/latin-500\.css/)
    expect(main).toMatch(/@fontsource\/jetbrains-mono\/latin-700\.css/)
  })
})
