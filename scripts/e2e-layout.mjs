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
  { width: 2520, height: 1080 },
]
const REQUIRED = [
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
  { width: 2520, height: 1080 },
  { width: 390, height: 844, mobile: true },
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

function overlaps(a, b) {
  return a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1
}

async function assertNoHorizontalOverflow(page, label) {
  const overflow = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    body: document.body.scrollWidth - document.body.clientWidth,
  }))
  assert(overflow.doc <= 1 && overflow.body <= 1, `${label}: horizontal overflow doc=${overflow.doc} body=${overflow.body}`)
}

async function assertTopBarClear(page, label) {
  const ids = ['game-picker', 'audio-quick-pill', 'display-quick-pill', 'stealth-toggle']
  const boxes = []
  for (const id of ids) {
    const handle = await page.$(`[data-testid="${id}"]`)
    if (!handle) continue
    const visible = await handle.evaluate((el) => {
      const style = getComputedStyle(el)
      const rect = el.getBoundingClientRect()
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0
    })
    if (visible) boxes.push({ id, ...(await box(page, `[data-testid="${id}"]`)) })
  }
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      assert(!overlaps(boxes[i], boxes[j]), `${label}: ${boxes[i].id} overlaps ${boxes[j].id}`)
    }
  }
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
    await page.goto(BASE, { waitUntil: 'domcontentloaded' })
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
    assert(stage.width > viewport.width * 0.55, `${viewport.width}: stage too narrow (${stage.width})`)
    await assertNoHorizontalOverflow(page, `${viewport.width}x${viewport.height}`)
    await assertTopBarClear(page, `${viewport.width}x${viewport.height}`)

    if (viewport.width >= 1366) {
      const side = await box(page, '.layout.training-layout .side')
      assert(side.width >= 200 && side.width <= 248, `${viewport.width}: sidebar width ${side.width} outside clamp(200px, 15vw, 248px)`)
    }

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
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('[data-testid="move-list-toggle"]')
  await click(page, 'move-list-toggle')
  await page.waitForSelector('.layout.training-layout.with-moves .move-drawer')
  const drawer = await page.$eval('.move-drawer', (el) => getComputedStyle(el).position)
  assert(drawer !== 'fixed', `desktop Move List should sit in the grid, got position:${drawer}`)
  const stageWithMoves = await box(page, '.stage')
  const drawerBox = await box(page, '.move-drawer')
  assert(
    drawerBox.left >= stageWithMoves.right - 2,
    'desktop Move List should sit beside the stage, not overlay it',
  )

  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('[data-testid="mobile-tabs"]')
  await page.waitForSelector('[data-testid="character-chip-header"]')
  const nav = await box(page, '[data-testid="mobile-tabs"]')
  const paddingBottom = await page.$eval('[data-testid="app-root"]', (el) =>
    Number.parseFloat(getComputedStyle(el).paddingBottom),
  )
  assert(paddingBottom + 1 >= nav.height, `mobile padding-bottom ${paddingBottom} < nav ${nav.height}`)
  await assertNoHorizontalOverflow(page, '390x844')
  await assertTopBarClear(page, '390x844')

  const lastStep = await page.$('.steps li:last-child, [data-testid="training-viewport"]')
  assert(lastStep, 'training content missing on mobile')
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const content = await box(page, '.steps li:last-child')
  const navAfter = await box(page, '[data-testid="mobile-tabs"]')
  assert(
    content.bottom <= navAfter.top + 1,
    `combo step overlaps bottom nav: step ${content.bottom} nav ${navAfter.top}`,
  )

  for (const viewport of REQUIRED) {
    await page.setViewport({
      width: viewport.width,
      height: viewport.height,
      isMobile: Boolean(viewport.mobile),
      hasTouch: Boolean(viewport.mobile),
    })
    await page.goto(BASE, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('[data-testid="training-stage"]')
    await page.waitForSelector('[data-testid="step-list"]')
    await assertNoHorizontalOverflow(page, `${viewport.width}x${viewport.height} required`)
    await assertTopBarClear(page, `${viewport.width}x${viewport.height} required`)
    const stage = await box(page, '[data-testid="training-stage"]')
    const steps = await box(page, '[data-testid="step-list"]')
    if (viewport.width < 1100) {
      assert(
        steps.top >= stage.bottom - 2,
        `${viewport.width}x${viewport.height}: trial card rail overlaps stage (${steps.top} < ${stage.bottom})`,
      )
    }
    const coach = await page.$('[data-testid="coaching"]')
    if (coach) {
      const coachBox = await box(page, '[data-testid="coaching"]')
      const canvas = await box(page, '[data-testid="training-stage-canvas"]')
      const floorY = await page.$eval('[data-testid="training-stage-canvas"]', (el) =>
        Number.parseFloat(el.dataset.floorY || '0'),
      )
      if (viewport.width >= 1100 && floorY > 0) {
        const feet = canvas.top + floorY
        assert(
          coachBox.top >= feet + 26,
          `${viewport.width}x${viewport.height}: Trial is armed overlaps floor ticks (coach ${coachBox.top} feet ${feet})`,
        )
      }
    }
    const rail = await page.$('[data-testid="hud-control-rail"]')
    assert(rail, `${viewport.width}: missing hud-control-rail`)
    const wrap = await page.$eval('[data-testid="hud-control-rail"]', (el) => getComputedStyle(el).flexWrap)
    assert(wrap === 'wrap', `${viewport.width}: control rail flex-wrap is ${wrap}`)
  }

  const noisy = errors.filter((e) => !e.includes('net::ERR_') && !e.includes('favicon'))
  assert(noisy.length === 0, `Console errors: ${noisy.join(' | ')}`)
  console.log('Layout E2E passed')
} catch (err) {
  console.error(err)
  process.exitCode = 1
} finally {
  await browser.close()
}
