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
  await page.waitForSelector('[data-testid="pro-lab-bar"]')

  await click(page, 'side-p2')
  const p2Step = await text(page, 'step-0')
  assert(p2Step.length > 0, 'P2 side should keep the active step visible')

  await click(page, 'speed-50')
  const badge = await text(page, 'practice-speed-badge')
  assert(badge.includes('Practice Speed (50%)'), `Missing practice badge: ${badge}`)
  await click(page, 'e2e-clear')
  await page.waitForSelector('[data-testid="grade-badge"]')
  const grade = await page.$eval('[data-testid="grade-badge"]', (el) => el.getAttribute('data-grade'))
  assert(grade === 'clear', `Slow-mo run awarded ${grade} instead of clear`)
  const diag = await text(page, 'grade-diagnostic')
  assert(!diag.includes('JUST FRAME'), `Slow-mo leaked Just Frame: ${diag}`)

  await click(page, 'speed-100')
  await click(page, 'retry-trial')
  await click(page, 'hit-confirm-toggle')
  // A confirm drill must not telegraph the outcome before cr.MK connects.
  assert(!(await page.$('[data-testid="hit-confirm-flash"]')), 'Confirm revealed before starter')
  await page.keyboard.down('s')
  await page.keyboard.down('Numpad6')
  await page.waitForSelector('[data-testid="hit-confirm-flash"]')
  await page.keyboard.up('Numpad6')
  await page.keyboard.up('s')
  const flash = await text(page, 'hit-confirm-flash')
  assert(flash === 'HIT' || flash === 'BLOCK', `Unexpected hit flash: ${flash}`)

  await click(page, 'play-rhythm')
  await click(page, 'mode-rehearsal')
  await page.waitForSelector('[data-testid="alternate-sides"]')
  await click(page, 'alternate-sides')
  await page.waitForSelector('[data-testid="side-streaks"]')

  await click(page, 'mode-custom')
  await page.waitForSelector('[data-testid="custom-builder"]')
  await page.$eval('[data-testid="custom-notation"]', (el) => {
    el.value = ''
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await page.type('[data-testid="custom-notation"]', '2MK > DR > 5HP > 236MK')
  await page.waitForSelector('[data-testid="custom-preview"]')
  const preview = await text(page, 'custom-preview')
  assert(preview.includes('236MK'), `Custom preview missing route: ${preview}`)
  await click(page, 'custom-public')
  await click(page, 'custom-save')

  await click(page, 'mode-profile')
  await page.waitForSelector('[data-testid="profile-panel"]')
  await page.waitForSelector('[data-testid="kudos-bar"]')
  const publicComments = await page.$$('textarea[data-testid*="comment"], [data-testid="public-comment"]')
  assert(publicComments.length === 0, 'Public profile must not include a comment box')

  await page.type('[data-testid="tourney-name"]', 'Friday Locals')
  await page.click('[data-testid="tourney-url"]', { clickCount: 3 })
  await page.type('[data-testid="tourney-url"]', 'http://challonge.com/bad')
  await click(page, 'tourney-save')
  await page.waitForSelector('[data-testid="tourney-error"]')
  const badUrl = await text(page, 'tourney-error')
  assert(badUrl.includes('https://'), `Non-https tournament URL should be rejected: ${badUrl}`)

  const urlField = await page.$('[data-testid="tourney-url"]')
  await urlField.click({ clickCount: 3 })
  await page.keyboard.press('Backspace')
  await urlField.type('https://www.start.gg/tournament/locals')
  await click(page, 'tourney-save')
  await page.waitForFunction(() => {
    const list = document.querySelector('[data-testid="tournament-list"]')
    return Boolean(list && list.textContent && list.textContent.includes('Friday Locals'))
  })
  await page.waitForSelector('[data-testid="tournament-list"]')
  const tourneys = await text(page, 'tournament-list')
  assert(tourneys.includes('Friday Locals'), `Tournament log missing: ${tourneys}`)

  await click(page, 'account-menu')
  await click(page, 'kudos-inbox-open')
  await page.waitForSelector('[data-testid="kudos-inbox"]')
  const inbox = await text(page, 'kudos-inbox')
  assert(inbox.includes('Clean anti-air') || inbox.includes('Lab Monster') || inbox.includes('Mark'), `Inbox missing demo note: ${inbox}`)

  await page.goto('http://127.0.0.1:5173/?e2e=1&profile=LABPARTNER', { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-testid="profile-handle"]')
  const demoHandle = await text(page, 'profile-handle')
  assert(demoHandle.includes('LABPARTNER'), `Demo profile failed: ${demoHandle}`)
  await page.waitForSelector('[data-testid="drill-combo-demo-public-bnb"]')
  await click(page, 'kudos-send')
  await click(page, 'drill-combo-demo-public-bnb')
  await page.waitForSelector('[data-testid="trial-name"]')

  await click(page, 'stealth-toggle')
  const stealthBody = await page.$eval('body', (el) => el.innerText)
  for (const leak of ['SF6', 'Boss Rush', 'Just Frame', 'Hitbox', 'GGs', 'Lab Monster', 'Play Rhythm']) {
    assert(!stealthBody.includes(leak), `Stealth leaked "${leak}"`)
  }
  const stealthLab = await text(page, 'pro-lab-bar')
  assert(stealthLab.includes('Side A') || stealthLab.includes('Side B'), `Stealth side labels missing: ${stealthLab}`)

  const noisy = errors.filter((e) => !e.includes('net::ERR_') && !e.includes('favicon'))
  assert(noisy.length === 0, `Console errors: ${noisy.join(' | ')}`)
  console.log('Pro Lab E2E passed')
} catch (err) {
  console.error(err)
  process.exitCode = 1
} finally {
  await browser.close()
}
