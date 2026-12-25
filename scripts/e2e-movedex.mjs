import puppeteer from 'puppeteer-core'

const BASE = process.env.E2E_URL ?? 'http://127.0.0.1:5173/?debug=1'
const chrome = process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable'

function assert(cond, message) {
  if (!cond) throw new Error(message)
}

async function text(page, testId) {
  return page.$eval(`[data-testid="${testId}"]`, (el) => el.textContent ?? '')
}

async function click(page, testId) {
  await page.waitForSelector(`[data-testid="${testId}"]`, { timeout: 15000 })
  await page.click(`[data-testid="${testId}"]`)
}

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--window-size=1400,900'],
})

const page = await browser.newPage()
await page.setViewport({ width: 1400, height: 900 })
page.setDefaultTimeout(20000)
const errors = []
page.on('pageerror', (err) => errors.push(String(err)))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text())
})

try {
  await page.goto(BASE, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-testid="app-root"]')

  await click(page, 'mode-moves')
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="move-count"]')
    return el && el.textContent && !el.textContent.includes('Loading')
  })
  const firstMove = await page.$('[data-testid="move-table"] button')
  assert(firstMove, 'Move list should render drillable moves')
  await firstMove.click()
  await page.waitForSelector('[data-testid="e2e-clear-sloppy"]')

  await click(page, 'e2e-clear-sloppy')
  await page.waitForSelector('[data-testid="grade-badge"]')
  assert((await page.$eval('[data-testid="grade-badge"]', (el) => el.getAttribute('data-grade'))) === 'clear', 'Sloppy clear should grade ★ Clear')
  const sloppyDiag = await text(page, 'grade-diagnostic')
  assert(sloppyDiag.includes('★ CONNECTED') && sloppyDiag.includes('extra input'), `Unexpected sloppy diagnostic: ${sloppyDiag}`)

  await click(page, 'retry-trial')
  await click(page, 'e2e-clear')
  await page.waitForFunction(() => document.querySelector('[data-testid="grade-badge"]')?.getAttribute('data-grade') === 'perfect')
  const perfectDiag = await text(page, 'grade-diagnostic')
  assert(perfectDiag.includes('★★ JUST FRAME'), `Unexpected perfect diagnostic: ${perfectDiag}`)
  await page.waitForSelector('[data-testid="wiki-badge"]')
  await page.click('[data-testid="tip-onBlock"]')
  await page.waitForSelector('[data-testid="frame-explain"]')
  await click(page, 'account-menu')
  await click(page, 'step25-open')
  await page.waitForSelector('[data-testid="step25-guide"]')
  await page.waitForSelector('[data-testid="frame-visualizer"]')
  await click(page, 'step25-close')
  const rates = await text(page, 'mastery-rates')
  assert(/\d+% Consistent · \d+% Perfect/.test(rates), `Mastery rates missing: ${rates}`)

  await click(page, 'mode-movedex')
  await page.waitForSelector('[data-testid="movedex-game-sf6"]')
  const gameCards = await page.$$('[data-testid^="movedex-game-"]')
  assert(gameCards.length === 12, `Expected 12 Move-Dex game cards, got ${gameCards.length}`)
  const totals = await text(page, 'movedex-totals')
  assert(totals.includes('439') && totals.includes('27971'), `Unexpected catalog totals: ${totals}`)

  await click(page, 'movedex-game-sf6')
  await page.waitForSelector('[data-testid="movedex-characters"]')
  await page.type('[data-testid="movedex-char-search"]', 'Chun')
  await click(page, 'movedex-char-chun-li')
  await page.waitForSelector('[data-testid="movedex-checklist"]')
  await click(page, 'movedex-cat-special')
  await click(page, 'movedex-status-all')
  const drill = await page.$('[data-testid^="drill-"]')
  assert(drill, 'Character checklist should expose Drill Now')
  await drill.click()
  await page.waitForSelector('[data-testid="trial-name"]')
  const drilled = await text(page, 'trial-name')
  assert(drilled && drilled !== 'No trial selected', 'Drill Now should arm a trial')

  await click(page, 'mode-profile')
  await click(page, 'mode-stats')
  await page.waitForSelector('[data-testid="stats-panel"]')
  await click(page, 'lens-ability')
  await page.waitForSelector('[data-testid="ability-stats"]')
  await click(page, 'lens-hardwork')
  await page.waitForSelector('[data-testid="hardwork-stats"]')
  await page.select('[data-testid="filter-game"]', 'sf6')
  await page.select('[data-testid="filter-controller"]', 'Hitbox')
  const hardWork = await text(page, 'hardwork-stats')
  assert(hardWork.includes('Lifetime reps') && hardWork.includes('Move-Dex completion'), `Hard Work stats incomplete: ${hardWork}`)
  await click(page, 'export-progress')

  await click(page, 'account-menu')
  await click(page, 'account-open')
  await page.waitForSelector('[data-testid="account-modal"]')
  await page.waitForSelector('[data-testid="account-local-mode"]')
  await page.$eval('[data-testid="account-tag"]', (el) => {
    el.value = ''
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await page.type('[data-testid="account-tag"]', 'FLEX')
  await click(page, 'account-close')

  await click(page, 'nav-train')
  await click(page, 'mode-boss')
  await click(page, 'start-daily')
  await page.waitForSelector('[data-testid="e2e-clear"]')
  for (let i = 0; i < 12; i += 1) {
    await page.waitForSelector('[data-testid="e2e-clear"]')
    await click(page, 'e2e-clear')
    await page.waitForFunction(() => {
      const status = document.querySelector('[data-testid="trial-status"]')?.textContent
      const done = document.querySelector('[data-testid="rush-result"]')
      return Boolean(done) || status === 'success' || status === 'running'
    })
    await new Promise((r) => setTimeout(r, 800))
  }
  await page.waitForSelector('[data-testid="rush-result"]', { timeout: 20000 })
  await page.waitForSelector('[data-testid="socd-verified-0"]')
  const badge = await text(page, 'socd-verified-0')
  assert(badge.includes('SOCD Verified'), `Missing SOCD badge: ${badge}`)

  await click(page, 'stealth-toggle')
  const title = await text(page, 'app-title')
  assert(title === 'Keystroke Latency & Input Diagnostics', `Stealth title drifted: ${title}`)
  await click(page, 'mode-movedex')
  const catalog = await page.$eval('[data-testid="mode-movedex"]', (el) => el.textContent ?? '')
  assert(catalog.includes('Catalog'), `Stealth Move-Dex label should stay neutral: ${catalog}`)
  const bodyText = await page.$eval('body', (el) => el.innerText)
  for (const leak of ['SF6', 'T8', 'Move-Dex', 'Boss Rush', 'Legendary', 'Godlike', 'Hitbox', 'Just Frame', 'Chun-Li']) {
    assert(!bodyText.includes(leak), `Stealth leaked "${leak}"`)
  }
  await click(page, 'account-menu')
  await click(page, 'account-open')
  const profile = await page.$eval('[data-testid="account-modal"] strong', (el) => el.textContent ?? '')
  assert(profile.includes('Profile'), `Stealth account label should stay neutral: ${profile}`)

  const noisy = errors.filter((e) => !e.includes('net::ERR_') && !e.includes('favicon'))
  assert(noisy.length === 0, `Console errors: ${noisy.join(' | ')}`)
  console.log('E2E passed')
} catch (err) {
  console.error(err)
  process.exitCode = 1
} finally {
  await browser.close()
}
