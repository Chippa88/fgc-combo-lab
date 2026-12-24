#!/usr/bin/env node
/**
 * Fetch public roster, move-list, and frame data for FGC Combo Lab.
 * Never invents frame numbers: missing fields stay null.
 */
import { spawn, spawnSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'public', 'data')
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const FETCHED_AT = new Date().toISOString()

const coverage = {
  fetchedAt: FETCHED_AT,
  games: {},
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function stripHtml(value) {
  if (value == null) return null
  const text = String(value)
    .replace(/'{2,}/g, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#0*39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
  return text.length ? text : null
}

function cleanField(value) {
  const text = stripHtml(value)
  if (!text) return null
  if (text === '-' || text === '—' || text === '?' || text.toLowerCase() === 'n/a') {
    return text === '-' || text === '—' ? text : null
  }
  return text
}

function slugify(name) {
  return String(name)
    .normalize('NFKD')
    .replace(/['’.]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
}

const ID_OVERRIDES = {
  sf6: {
    'A.K.I.': 'aki',
    'C.Viper': 'c-viper',
    Dee_Jay: 'dee-jay',
    'Dee Jay': 'dee-jay',
    'E.Honda': 'e-honda',
    'M.Bison': 'm-bison',
    'Chun-Li': 'chun-li',
  },
  strive: {
    'Sol Badguy': 'sol',
    'Ky Kiske': 'ky',
    Bridget: 'bridget',
    'Ramlethal Valentine': 'ramlethal',
  },
  cotw: {
    Preecha: 'preecha',
    'Mai Shiranui': 'mai',
    'Terry Bogard': 'terry',
  },
}

function characterId(game, name) {
  return ID_OVERRIDES[game]?.[name] ?? slugify(name)
}

function displayName(game, name) {
  if (game === 'sf6') return name.replaceAll('_', ' ')
  return name
}

function categorize(rawType, notation, name) {
  const t = `${rawType ?? ''} ${notation ?? ''} ${name ?? ''}`.toLowerCase()
  if (/\bthrow\b/.test(t) || /(^|[\s,])t($|[\s,])/.test(t) || t.includes('th(')) return 'throw'
  if (/(super|overdrive|rage art|rage|hidden gear|sa[123]|ultimate)/.test(t)) return 'super'
  if (/(special|236|214|623|421|41236|63214)/.test(t) && !/normal/.test(t)) return 'special'
  if (/(unique|command|target combo|f\.|6[a-z]|4[a-z]|3[a-z])/.test(t)) return 'unique'
  if (rawType) {
    const r = String(rawType).toLowerCase()
    if (r.includes('throw')) return 'throw'
    if (r.includes('super') || r.includes('overdrive') || r.includes('rage')) return 'super'
    if (r.includes('special')) return 'special'
    if (r.includes('command') || r.includes('unique')) return 'unique'
    if (r.includes('normal')) return 'normal'
  }
  return 'normal'
}

function guardLevel(raw) {
  const text = cleanField(raw)
  if (!text) return null
  const t = text.toLowerCase()
  if (t.includes('throw') || t === 't' || t.startsWith('th')) return 'Throw'
  if (t.includes('unblock')) return 'Unblockable'
  if (t === 'low' || t.includes('low')) return 'Low'
  if (t === 'high' || t.includes('overhead') || t === 'h') return 'High'
  if (t === 'mid' || t === 'all' || t === 'lh' || t === 'hl' || t.includes('mid')) return 'Mid'
  if (t === 'l') return 'Low'
  if (t === 'm') return 'Mid'
  return text
}

function moveRecord(partial) {
  return {
    id: partial.id,
    name: partial.name || partial.notation || 'Unknown',
    notation: partial.notation || '',
    category: partial.category || 'normal',
    startup: cleanField(partial.startup),
    active: cleanField(partial.active),
    recovery: cleanField(partial.recovery),
    total: cleanField(partial.total),
    onHit: cleanField(partial.onHit),
    onBlock: cleanField(partial.onBlock),
    damage: cleanField(partial.damage),
    guard: guardLevel(partial.guard),
    cancel: cleanField(partial.cancel),
    notes: cleanField(partial.notes),
  }
}

function hasRealFrames(move) {
  return Boolean(move.startup || move.active || move.recovery || move.onHit || move.onBlock)
}

async function writeJson(file, data) {
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, `${JSON.stringify(data, null, 2)}\n`)
}

function curlText(url) {
  const result = spawnSync(
    'curl',
    ['-sS', '-L', '-A', UA, '-H', 'Accept: application/json,text/html,*/*', url],
    { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 },
  )
  if (result.status !== 0) {
    throw new Error(result.stderr || `curl failed ${url}`)
  }
  return result.stdout
}

async function fetchText(url, { retries = 3 } = {}) {
  let lastError
  for (let i = 0; i < retries; i += 1) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json,text/html,*/*' },
      })
      const text = await res.text()
      if (!res.ok) throw new Error(`${res.status} ${url}`)
      if (text.includes('Just a moment...') || text.includes('cf-mitigated') || text.includes('Please wait')) {
        throw new Error(`cloudflare ${url}`)
      }
      return text
    } catch (err) {
      lastError = err
      try {
        const text = curlText(url)
        if (text.includes('Just a moment...') || text.includes('Please wait')) {
          throw new Error(`cloudflare ${url}`)
        }
        if (text.trim().startsWith('{') || text.trim().startsWith('[')) return text
      } catch (curlErr) {
        lastError = curlErr
      }
      await sleep(400 * (i + 1))
    }
  }
  throw lastError
}

async function fetchJson(url) {
  const text = await fetchText(url)
  return JSON.parse(text)
}

function cargoUrl(base, params) {
  const url = new URL(base)
  url.searchParams.set('action', 'cargoquery')
  url.searchParams.set('format', 'json')
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  return url.toString()
}

async function cargoAll(fetchJsonFn, api, table, fields, extra = {}) {
  const rows = []
  let offset = 0
  const limit = 500
  for (;;) {
    const url = cargoUrl(api, {
      tables: table,
      fields,
      limit: String(limit),
      offset: String(offset),
      ...extra,
    })
    const data = await fetchJsonFn(url)
    if (data.error) throw new Error(`${table}: ${data.error.info || data.error.code}`)
    const batch = (data.cargoquery ?? []).map((row) => row.title ?? row)
    rows.push(...batch)
    if (batch.length < limit) break
    offset += limit
    await sleep(80)
  }
  return rows
}

class ChromeSession {
  constructor() {
    this.proc = null
    this.ws = null
    this.nextId = 1
    this.pending = new Map()
    this.port = 9222 + Math.floor(Math.random() * 200)
  }

  async start() {
    this.proc = spawn(
      'google-chrome',
      [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        `--remote-debugging-port=${this.port}`,
        `--user-data-dir=/tmp/fgc-combo-lab-chrome-${this.port}`,
        `--user-agent=${UA}`,
        'about:blank',
      ],
      { stdio: 'ignore' },
    )
    let version
    for (let i = 0; i < 40; i += 1) {
      try {
        version = await fetch(`http://127.0.0.1:${this.port}/json/version`).then((r) => r.json())
        break
      } catch {
        await sleep(150)
      }
    }
    if (!version?.webSocketDebuggerUrl) throw new Error('Chrome CDP did not start')
    const pages = await fetch(`http://127.0.0.1:${this.port}/json/list`).then((r) => r.json())
    const page = pages.find((p) => p.type === 'page') ?? pages[0]
    this.ws = new WebSocket(page.webSocketDebuggerUrl)
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve)
      this.ws.addEventListener('error', reject)
    })
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data))
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        if (msg.error) reject(new Error(msg.error.message))
        else resolve(msg.result)
      }
    })
    await this.send('Page.enable')
    await this.send('Runtime.enable')
  }

  send(method, params = {}) {
    const id = this.nextId
    this.nextId += 1
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }

  async navigate(url) {
    await this.send('Page.navigate', { url })
    await sleep(2500)
    for (let i = 0; i < 20; i += 1) {
      const title = await this.evaluate('document.title')
      const body = await this.evaluate('document.body ? document.body.innerText.slice(0, 80) : ""')
      if (!String(title).includes('Just a moment') && !String(body).includes('Just a moment')) return
      await sleep(1000)
    }
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.text || 'evaluate failed')
    }
    return result.result?.value
  }

  async fetchJson(url) {
    await this.navigate(url)
    const text = await this.evaluate(`
      (document.querySelector('pre') && document.querySelector('pre').innerText)
        || document.body.innerText
    `)
    if (!text || text.includes('Just a moment...')) throw new Error(`cloudflare ${url}`)
    const start = text.indexOf('{')
    const end = text.lastIndexOf('}')
    if (start < 0 || end < 0) throw new Error(`no json ${url}`)
    return JSON.parse(text.slice(start, end + 1))
  }

  async close() {
    try {
      this.ws?.close()
    } catch {
      /* ignore */
    }
    this.proc?.kill('SIGTERM')
  }
}

async function withChrome(origin, fn) {
  const chrome = new ChromeSession()
  await chrome.start()
  try {
    await chrome.navigate(origin)
    return await fn(chrome)
  } finally {
    await chrome.close()
  }
}

async function writeGame(game, source, characters) {
  const roster = {
    game,
    source,
    fetchedAt: FETCHED_AT,
    characters: characters.map((c) => ({
      id: c.id,
      name: c.name,
      moveCount: c.moves.length,
      framedMoves: c.moves.filter(hasRealFrames).length,
    })),
  }
  await writeJson(path.join(OUT, game, 'roster.json'), roster)
  for (const character of characters) {
    await writeJson(path.join(OUT, game, `${character.id}.json`), {
      id: character.id,
      name: character.name,
      game,
      source,
      fetchedAt: FETCHED_AT,
      moves: character.moves,
    })
  }
  const moves = characters.reduce((n, c) => n + c.moves.length, 0)
  const framed = characters.reduce((n, c) => n + c.moves.filter(hasRealFrames).length, 0)
  coverage.games[game] = {
    source,
    characters: characters.length,
    moves,
    movesWithFrameData: framed,
    missingCharacters: characters.filter((c) => c.moves.length === 0).map((c) => c.name),
  }
  console.log(
    `${game}: ${characters.length} characters, ${moves} moves, ${framed} with frame data (${source})`,
  )
}

async function syncSf6() {
  const api = 'https://wiki.supercombo.gg/api.php'
  const source = 'SuperCombo Wiki SF6_FrameData / SF6_CharacterData'
  const chars = await cargoAll(fetchJson, api, 'SF6_CharacterData', 'chara,name')
  const skip = new Set(['Kimberly (Base)', 'Kimberly (SA3)'])
  const names = [...new Set(chars.map((c) => c.chara).filter((n) => n && !skip.has(n)))]
  const rows = await cargoAll(
    fetchJson,
    api,
    'SF6_FrameData',
    'chara,moveId,moveType,input,name,damage,startup,active,recovery,total,guard,cancel,hitAdv,blockAdv,notes',
  )
  const byChar = new Map()
  for (const row of rows) {
    const key = row.chara
    if (!key || skip.has(key)) continue
    if (!byChar.has(key)) byChar.set(key, [])
    byChar.get(key).push(row)
  }
  const characters = names.map((wikiName) => {
    const id = characterId('sf6', wikiName)
    const moves = (byChar.get(wikiName) ?? []).map((row, i) =>
      moveRecord({
        id: row.moveId || `${id}-${i}`,
        name: stripHtml(row.name) || row.input,
        notation: row.input,
        category: categorize(row.moveType, row.input, row.name),
        startup: row.startup,
        active: row.active,
        recovery: row.recovery,
        total: row.total,
        onHit: row.hitAdv,
        onBlock: row.blockAdv,
        damage: row.damage,
        guard: row.guard,
        cancel: row.cancel,
        notes: row.notes,
      }),
    )
    return { id, name: displayName('sf6', wikiName), moves }
  })
  await writeGame('sf6', source, characters)
}

async function syncStrive() {
  const source = 'Dustloop Wiki MoveData_GGST / ggstCharacters'
  await withChrome('https://www.dustloop.com/wiki/Main_Page', async (chrome) => {
    const api = 'https://www.dustloop.com/wiki/api.php'
    const fetchJsonFn = (url) => chrome.fetchJson(url)
    const chars = await cargoAll(fetchJsonFn, api, 'ggstCharacters', 'name')
    const names = [
      ...new Set(
        chars
          .map((c) => c.name)
          .filter((n) => n && !n.includes('(')),
      ),
    ]
    const rows = await cargoAll(
      fetchJsonFn,
      api,
      'MoveData_GGST',
      'chara,name,input,damage,guard,startup,active,recovery,onHit,onBlock,type,cancel,notes',
    )
    const byChar = new Map()
    for (const row of rows) {
      if (!row.chara || String(row.chara).includes('(')) continue
      if (!byChar.has(row.chara)) byChar.set(row.chara, [])
      byChar.get(row.chara).push(row)
    }
    const characters = names.map((wikiName) => {
      const id = characterId('strive', wikiName)
      const moves = (byChar.get(wikiName) ?? []).map((row, i) =>
        moveRecord({
          id: `${id}-${row.input || i}`,
          name: stripHtml(row.name) || row.input,
          notation: row.input,
          category: categorize(row.type, row.input, row.name),
          startup: row.startup,
          active: row.active,
          recovery: row.recovery,
          onHit: row.onHit,
          onBlock: row.onBlock,
          damage: row.damage,
          guard: row.guard,
          cancel: row.cancel,
          notes: Array.isArray(row.notes) ? row.notes.join(' ') : row.notes,
        }),
      )
      return { id, name: wikiName, moves }
    })
    await writeGame('strive', source, characters)
  })
}

async function syncTekken() {
  const source = 'Wavu Wiki Move cargo (TekkenDocs roster)'
  const roster = await fetchJson('https://tekkendocs.com/api/t8/characters')
  const chars = roster.characters ?? []
  const rows = await cargoAll(
    fetchJson,
    'https://wavu.wiki/w/api.php',
    'Move',
    'id,name,input,target,damage,startup,recv,tot,block,hit,notes',
  )
  const names = chars.map((c) => c.wavuName || c.displayName).sort((a, b) => b.length - a.length)
  const byPrefix = new Map()
  for (const row of rows) {
    const id = String(row.id ?? '')
    const prefix = names.find((name) => id === name || id.startsWith(`${name}-`))
    if (!prefix) continue
    if (!byPrefix.has(prefix)) byPrefix.set(prefix, [])
    byPrefix.get(prefix).push(row)
  }
  const characters = chars.map((c) => {
    const wavuName = c.wavuName || c.displayName
    const id = c.id
    const moves = (byPrefix.get(wavuName) ?? []).map((row, i) => {
        const notation = row.id?.startsWith(`${wavuName}-`)
        ? row.id.slice(wavuName.length + 1)
        : row.input || ''
      return moveRecord({
        id: row.id || `${id}-${i}`,
        name: row.name || notation,
        notation,
        category: categorize(row.target, notation, row.name),
        startup: row.startup,
        recovery: row.recv,
        total: row.tot,
        onHit: row.hit,
        onBlock: row.block,
        damage: row.damage,
        guard: row.target,
        notes: row.notes,
      })
    })
    return { id, name: c.displayName || wavuName, moves }
  })
  await writeGame('tekken8', source, characters)
}

async function syncCotw() {
  const source =
    'Dream Cancel Wiki MoveData_COTW (SuperCombo has no CotW cargo tables; SuperCombo links out to Dream Cancel)'
  await withChrome('https://dreamcancel.com/wiki/Main_Page', async (chrome) => {
    const api = 'https://dreamcancel.com/w/api.php'
    const fetchJsonFn = (url) => chrome.fetchJson(url)
    const rows = await cargoAll(
      fetchJsonFn,
      api,
      'MoveData_COTW',
      'chara,moveId,input,name,damage,guard,cancel,startup,active,recovery,hitadv,blockadv,header',
    )
    const byChar = new Map()
    for (const row of rows) {
      if (!row.chara) continue
      if (/character name/i.test(row.chara)) continue
      if (row.chara === 'Duck' || row.chara === 'Rick') continue
      if (!byChar.has(row.chara)) byChar.set(row.chara, [])
      byChar.get(row.chara).push(row)
    }
    const characters = [...byChar.keys()].sort().map((wikiName) => {
      const id = characterId('cotw', wikiName)
      const moves = byChar.get(wikiName).map((row, i) =>
        moveRecord({
          id: row.moveId || `${id}-${i}`,
          name: stripHtml(row.name) || row.input,
          notation: row.input,
          category: categorize(row.header, row.input, row.name),
          startup: row.startup,
          active: row.active,
          recovery: row.recovery,
          onHit: row.hitadv,
          onBlock: row.blockadv,
          damage: row.damage,
          guard: row.guard,
          cancel: row.cancel,
        }),
      )
      return { id, name: wikiName, moves }
    })
    await writeGame('cotw', source, characters)
  })
}

function parseMoveInfoBlocks(wikitext) {
  const moves = []
  const re = /\{\{MoveInfo([\s\S]*?)\n\s*\}\}/g
  let match
  while ((match = re.exec(wikitext))) {
    const body = match[1]
    const fields = {}
    for (const line of body.split('\n')) {
      const m = line.match(/^\s*\|\s*([a-zA-Z0-9_]+)\s*=\s*(.*)$/)
      if (m) fields[m[1].toLowerCase()] = m[2].trim()
    }
    if (!fields.input && fields.moveidname) fields.input = fields.moveidname
    if (!fields.input && !fields.damage && !fields.startup) continue
    moves.push(fields)
  }
  return moves
}

function parseLuaFrameData(lua) {
  const moves = []
  const re = /\["([^"]+)"\]\s*=\s*\{([^{}]+)\}/g
  let match
  while ((match = re.exec(lua))) {
    const body = match[2]
    if (!body.includes('["startup"]') && !body.includes('["input"]')) continue
    const fields = { name: match[1] }
    for (const line of body.split('\n')) {
      const m = line.match(/\["([^"]+)"\]\s*=\s*"([^"]*)"/)
      if (m) fields[m[1]] = m[2]
    }
    if (!fields.input && !fields.startup) continue
    moves.push(fields)
  }
  return moves
}

async function sync2xko() {
  const api = 'https://wiki.play2xko.com/en-us/api.php'
  const source = '2XKO Wiki Module:FrameData/* and champion MoveInfo templates'
  const champs = [
    'Ahri',
    'Akali',
    'Blitzcrank',
    'Braum',
    'Caitlyn',
    'Darius',
    'Ekko',
    'Illaoi',
    'Jinx',
    'Lux',
    'Samira',
    'Senna',
    'Sett',
    'Teemo',
    'Thresh',
    'Vi',
    'Warwick',
    'Yasuo',
  ]
  const characters = []
  for (const name of champs) {
    let parsed = []
    try {
      const luaUrl = `${api}?action=parse&page=${encodeURIComponent(`Module:FrameData/${name}`)}&prop=wikitext&format=json`
      const lua = await fetchJson(luaUrl)
      parsed = parseLuaFrameData(lua.parse?.wikitext?.['*'] ?? '')
    } catch {
      parsed = []
    }
    if (parsed.length === 0) {
      const url = `${api}?action=parse&page=${encodeURIComponent(name)}&prop=wikitext&format=json`
      try {
        const data = await fetchJson(url)
        parsed = parseMoveInfoBlocks(data.parse?.wikitext?.['*'] ?? '')
      } catch (err) {
        console.warn(`2XKO ${name}: ${err.message}`)
      }
    }
    const id = characterId('2xko', name)
    const moves = parsed.map((row, i) =>
      moveRecord({
        id: `${id}-${row.input || i}`,
        name: row.input,
        notation: row.input,
        category: categorize(row.input, row.input, row.input),
        startup: row.startup,
        active: row.active,
        recovery: row.recovery,
        onHit: row.onhit,
        onBlock: row.onblock,
        damage: row.damage,
        guard: row.guard,
        cancel: row.cancel,
        notes: row.description,
      }),
    )
    characters.push({ id, name, moves })
    await sleep(80)
  }
  await writeGame('2xko', source, characters)
}

async function main() {
  await mkdir(OUT, { recursive: true })
  try {
    const prev = JSON.parse(await readFile(path.join(OUT, 'coverage.json'), 'utf8'))
    if (prev?.games) coverage.games = { ...prev.games }
  } catch {
    /* first run */
  }
  const only = process.argv.find((a) => a.startsWith('--games='))?.slice(8)
  const wanted = only ? new Set(only.split(',')) : null
  const jobs = [
    ['sf6', syncSf6],
    ['tekken8', syncTekken],
    ['2xko', sync2xko],
    ['strive', syncStrive],
    ['cotw', syncCotw],
  ].filter(([game]) => !wanted || wanted.has(game))
  for (const [game, fn] of jobs) {
    try {
      await fn()
    } catch (err) {
      console.error(`${game} sync failed:`, err)
      coverage.games[game] = {
        source: 'unreachable',
        error: String(err.message || err),
        characters: 0,
        moves: 0,
        movesWithFrameData: 0,
      }
    }
  }
  await writeJson(path.join(OUT, 'coverage.json'), coverage)
  console.log('Wrote', path.join(OUT, 'coverage.json'))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
