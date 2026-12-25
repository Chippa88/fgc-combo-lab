import puppeteer from 'puppeteer-core'

const BASE = process.env.E2E_URL ?? 'http://127.0.0.1:5173/'
const chrome =
  process.env.CHROME_PATH ??
  (process.env.CHROME_BIN || '/usr/bin/google-chrome-stable')
const DESKTOPS = [
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]

function assert(cond, message) {
  if (!cond) throw new Error(message)
}

async function click(page, testId) {
  await page.waitForSelector(`[data-testid="${testId}"]`, { timeout: 15000 })
  await page.click(`[data-testid="${testId}"]`)
}

async function box(page, selector) {
  return page.$eval(selector, (el) => {
    const rect = el.getBoundingClientRect()
    return {
      left: rect.left,
      right: rect.right,
      top: rect.top,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
    }
  })
}

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu'],
})

const page = await browser.newPage()
page.setDefaultTimeout(20000)
const errors = []
page.on('pageerror', (err) => errors.push(String(err)))

try {
  for (const viewport of DESKTOPS) {
    await page.setViewport(viewport)
    await page.goto(BASE, { waitUntil: 'networkidle0' })
    await page.waitForSelector('[data-testid="app-root"]')
    await page.waitForSelector('.layout.training-layout')
    await page.waitForSelector('.stage')

    const layout = await box(page, '.layout.training-layout')
    const stage = await box(page, '.stage')
    const app = await box(page, '[data-testid="app-root"]')
    assert(
      Math.abs(layout.right - app.right) <= 4,
      `${viewport.width}x${viewport.height}: training layout right ${layout.right} vs app ${app.right}`,
    )
    assert(
      app.right - stage.right <= 12,
      `${viewport.width}x${viewport.height}: stage right ${stage.right} leaves dead space before ${app.right}`,
    )
    assert(stage.width > viewport.width * 0.7, `${viewport.width}: stage too narrow (${stage.width})`)
    const viz = await page.$('[data-testid="controller-viz"]')
    assert(viz, `${viewport.width}: live input visualizer missing on desktop`)
    const top = await box(page, '[data-testid="practice-top-rail"]')
    const bottom = await box(page, '[data-testid="practice-bottom-rail"]')
    const canvas = await box(page, '[data-testid="training-stage"]')
    assert(top.bottom <= canvas.top + 2, `${viewport.width}: top rail overlaps stage`)
    assert(canvas.bottom <= bottom.top + 2, `${viewport.width}: bottom rail overlaps stage`)

    await click(page, 'mode-movedex')
    await page.waitForSelector('.layout.dex-layout')
    await page.waitForSelector('.movedex')
    const dex = await box(page, '.layout.dex-layout')
    const movedex = await box(page, '.movedex')
    assert(dex.width > 900, `${viewport.width}: dex-layout crushed to ${dex.width}px`)
    assert(movedex.width > 900, `${viewport.width}: Move-Dex crushed to ${movedex.width}px`)

    await click(page, 'mode-profile')
    await page.waitForSelector('.layout.dex-layout')
    await page.waitForSelector('.profile-panel, .stats-panel, [data-testid="profile-subtabs"]')
    const profile = await box(page, '.layout.dex-layout')
    assert(profile.width > 900, `${viewport.width}: Profile crushed to ${profile.width}px`)

    await click(page, 'nav-train')
    await page.waitForSelector('.layout.training-layout')
  }

  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(BASE, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-testid="move-list-toggle"]')
  await click(page, 'move-list-toggle')
  await page.waitForSelector('.layout.training-layout.with-moves .move-drawer')
  const drawer = await page.$eval('.move-drawer', (el) => getComputedStyle(el).position)
  assert(drawer !== 'fixed', `desktop Move List should sit in the grid, got position:${drawer}`)

  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
  await page.goto(BASE, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-testid="mobile-tabs"]')
  await page.waitForSelector('[data-testid="character-chip-header"]')
  const nav = await box(page, '[data-testid="mobile-tabs"]')
  const paddingBottom = await page.$eval('[data-testid="app-root"]', (el) =>
    Number.parseFloat(getComputedStyle(el).paddingBottom),
  )
  assert(paddingBottom + 1 >= nav.height, `mobile padding-bottom ${paddingBottom} < nav ${nav.height}`)

  const lastStep = await page.$('.steps li:last-child, [data-testid="training-viewport"]')
  assert(lastStep, 'training content missing on mobile')
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const content = await box(page, '.steps li:last-child')
  const navAfter = await box(page, '[data-testid="mobile-tabs"]')
  assert(
    content.bottom <= navAfter.top + 1,
    `combo step overlaps bottom nav: step ${content.bottom} nav ${navAfter.top}`,
  )

  const noisy = errors.filter((e) => !e.includes('net::ERR_') && !e.includes('favicon'))
  assert(noisy.length === 0, `Console errors: ${noisy.join(' | ')}`)
  console.log('Layout E2E passed')
} catch (err) {
  console.error(err)
  process.exitCode = 1
} finally {
  await browser.close()
}
