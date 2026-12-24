#!/usr/bin/env node
/**
 * Fetch public roster, move-list, and frame data for FGC Combo Lab.
 * Never invents frame numbers: missing fields stay null.
 */
import { spawn, spawnSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { stripMoveNotesHtml } from './strip-move-notes.mjs'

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
    .replace(/\[\[Category:[^\]]+\]\]/gi, ' ')
    .replace(/Category:[A-Za-z0-9 _-]+/g, ' ')
    .replace(/\{\{[^}]+\}\}/g, ' ')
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
  if (text === '-' || text === '—' || text === '?' || text.toLowerCase() === 'n/a' || text.toLowerCase() === 'none') {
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
  bbcf: {
    'Ragna the Bloodedge': 'ragna-the-bloodedge',
    'Carl Clover': 'carl-clover',
    'Naoto Kurogane': 'naoto-kurogane',
    'Rachel Alucard': 'rachel-alucard',
  },
  mbtl: {
    'Shiki Tohno': 'shiki-tohno',
    Ciel: 'ciel',
    'Aoko Aozaki': 'aoko-aozaki',
    'Red Arcueid': 'red-arcueid',
  },
  dbfz: {
    Cell: 'cell',
    'Gohan (Adult)': 'gohan-adult',
    'Vegito (SSGSS)': 'vegito-ssgss',
    'Gogeta (SSGSS)': 'gogeta-ssgss',
  },
  umvc3: {
    Magneto: 'magneto',
    Dante: 'dante',
    Zero: 'zero',
    Vergil: 'vergil',
  },
  usf4: {
    'Evil Ryu': 'evil-ryu',
    'C. Viper': 'c-viper',
    Sakura: 'sakura',
    Ryu: 'ryu',
  },
  mk1: {
    'Johnny Cage': 'johnny-cage',
    Kenshi: 'kenshi',
    Scorpion: 'scorpion',
    Smoke: 'smoke',
  },
  tokon: {
    Storm: 'storm',
    'Spider-Man': 'spider-man',
    Magneto: 'magneto',
    Wolverine: 'wolverine',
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
        notes: stripMoveNotesHtml(row.notes),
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

function wikiTitle(name) {
  return String(name).replaceAll(' ', '_')
}

function splitTemplateParams(body) {
  const parts = []
  let current = ''
  let depth = 0
  for (let i = 0; i < body.length; i += 1) {
    const pair = body.slice(i, i + 2)
    if (pair === '{{') {
      depth += 1
      current += pair
      i += 1
      continue
    }
    if (pair === '}}') {
      depth = Math.max(0, depth - 1)
      current += pair
      i += 1
      continue
    }
    if (body[i] === '|' && depth === 0) {
      parts.push(current)
      current = ''
      continue
    }
    current += body[i]
  }
  parts.push(current)
  return parts
}

function extractTemplates(wikitext, name) {
  const needle = `{{${name}`
  const out = []
  let i = 0
  while (i < wikitext.length) {
    const start = wikitext.indexOf(needle, i)
    if (start < 0) break
    const after = wikitext[start + needle.length]
    if (after && /[A-Za-z0-9_-]/.test(after)) {
      i = start + needle.length
      continue
    }
    let k = start + 2
    let depth = 1
    while (k < wikitext.length - 1 && depth > 0) {
      const pair = wikitext.slice(k, k + 2)
      if (pair === '{{') {
        depth += 1
        k += 2
        continue
      }
      if (pair === '}}') {
        depth -= 1
        k += 2
        continue
      }
      k += 1
    }
    out.push(wikitext.slice(start + 2, k - 2))
    i = k
  }
  return out
}

function namedFields(templateBody) {
  const fields = {}
  const parts = splitTemplateParams(templateBody)
  for (const part of parts.slice(1)) {
    const m = part.match(/^\s*([A-Za-z0-9_]+)\s*=\s*([\s\S]*)$/)
    if (m) fields[m[1].toLowerCase()] = m[2].trim()
  }
  return fields
}

const USF4_TOKENS = {
  lp: 'LP',
  mp: 'MP',
  hp: 'HP',
  lk: 'LK',
  mk: 'MK',
  hk: 'HK',
  p: 'P',
  k: 'K',
  qcf: '236',
  qcb: '214',
  dp: '623',
  hcf: '41236',
  hcb: '63214',
  ex: 'EX',
  f: 'F',
  b: 'B',
  d: 'D',
  u: 'U',
  n: 'N',
}

function expandUsf4(value) {
  if (!value) return ''
  return String(value)
    .replace(/\{\{\s*([A-Za-z0-9]+)\s*\}\}/g, (_, token) => USF4_TOKENS[token.toLowerCase()] ?? token)
    .replace(/\s+/g, ' ')
    .trim()
}

function parseUsf4Rows(wikitext) {
  const rows = extractTemplates(wikitext, 'USFIVFrameDataRow')
  const moves = []
  for (const body of rows) {
    const params = splitTemplateParams(body).slice(1)
    const name = expandUsf4(params[0] || params[1] || '')
    const notation = expandUsf4(params[4] || params[2] || name)
    if (!name && !notation) continue
    if (/^-+$/.test(name) && /^-+$/.test(notation)) continue
    moves.push({
      name: name || notation,
      notation: notation || name,
      damage: params[5],
      guard: params[8],
      cancel: params[9],
      startup: params[10],
      active: params[11],
      recovery: params[12],
      total: params[13],
      onBlock: params[16],
      onHit: params[17],
      notes: params[18],
    })
  }
  return moves
}

function parseUmvc3Moves(wikitext) {
  const blocks = extractTemplates(wikitext, 'MoveData')
  const moves = []
  for (const body of blocks) {
    const fields = namedFields(body)
    const dataTemplates = extractTemplates(fields.data || body, 'AttackData-UMVC3')
    const data = dataTemplates.length ? namedFields(dataTemplates[0]) : {}
    const name = stripHtml(fields.name) || fields.input
    const notation = stripHtml(fields.input) || name
    if (!name && !notation) continue
    moves.push({
      name: name || notation,
      notation: notation || name,
      damage: data.damage,
      guard: data.guard,
      startup: data.startup,
      active: data.active,
      recovery: data.recovery,
      onHit: data.onhit,
      onBlock: data.onblock,
      cancel: data.cancel,
      notes: data.properties || data.description,
      categoryHint: fields.input,
    })
  }
  return moves
}

function mk1Notation(input) {
  const text = stripHtml(input) || ''
  return text.replace(/^S(?=[0-9djDJ])/, '')
}

function dustloopMoves(game, wikiName, rows) {
  const id = characterId(game, wikiName)
  return rows.map((row, i) =>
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
}

async function parseWikiPage(api, page) {
  const url = `${api}?action=parse&page=${encodeURIComponent(page)}&prop=wikitext&format=json`
  const data = await fetchJson(url)
  return data.parse?.wikitext?.['*'] ?? ''
}

async function syncDustloopGame({ game, table, charTable, source, skipNames = [] }) {
  await withChrome('https://www.dustloop.com/wiki/Main_Page', async (chrome) => {
    const api = 'https://www.dustloop.com/wiki/api.php'
    const fetchJsonFn = (url) => chrome.fetchJson(url)
    const chars = await cargoAll(fetchJsonFn, api, charTable, 'name')
    const skip = new Set(skipNames)
    const names = [
      ...new Set(
        chars
          .map((c) => c.name)
          .filter((n) => n && !skip.has(n) && !String(n).includes('(Awakened)')),
      ),
    ]
    const fieldSets = [
      'chara,name,input,damage,guard,startup,active,recovery,onHit,onBlock,type,cancel,notes',
      'chara,name,input,damage,guard,startup,active,recovery,onBlock,type,cancel,notes',
      'chara,name,input,damage,guard,startup,active,recovery,onHit,onBlock,type,notes',
      'chara,name,input,damage,guard,startup,active,recovery,onBlock,type,notes',
    ]
    let rows = []
    let lastError
    for (const fields of fieldSets) {
      try {
        rows = await cargoAll(fetchJsonFn, api, table, fields)
        lastError = null
        break
      } catch (err) {
        lastError = err
      }
    }
    if (lastError) throw lastError
    const byChar = new Map()
    for (const row of rows) {
      if (!row.chara || skip.has(row.chara)) continue
      if (!byChar.has(row.chara)) byChar.set(row.chara, [])
      byChar.get(row.chara).push(row)
    }
    const rosterNames = names.length ? names : [...byChar.keys()].sort()
    const characters = rosterNames.map((wikiName) => ({
      id: characterId(game, wikiName),
      name: wikiName,
      moves: dustloopMoves(game, wikiName, byChar.get(wikiName) ?? []),
    }))
    await writeGame(game, source, characters)
  })
}

async function syncBbcf() {
  await syncDustloopGame({
    game: 'bbcf',
    table: 'MoveData_BBCF',
    charTable: 'bbcfCharacters',
    source: 'Dustloop Wiki MoveData_BBCF / bbcfCharacters',
  })
}

async function syncDbfz() {
  await syncDustloopGame({
    game: 'dbfz',
    table: 'MoveData_DBFZ',
    charTable: 'dbfzCharacters',
    source: 'Dustloop Wiki MoveData_DBFZ / dbfzCharacters',
  })
}

async function syncTokon() {
  await syncDustloopGame({
    game: 'tokon',
    table: 'MoveData_MTFS',
    charTable: 'mtfsCharacters',
    source: 'Dustloop Wiki MoveData_MTFS / mtfsCharacters',
    skipNames: ['Champion (Awakened)'],
  })
}

async function syncMbtl() {
  const source = 'Mizuumi Wiki MBTL_MoveData'
  await withChrome('https://wiki.gbl.gg/w/Main_Page', async (chrome) => {
    const api = 'https://wiki.gbl.gg/api.php'
    const fetchJsonFn = (url) => chrome.fetchJson(url)
    const rows = await cargoAll(
      fetchJsonFn,
      api,
      'MBTL_MoveData',
      'chara,moveId,name,input,damage,guard,startup,active,recovery,frameAdv,cancel,property',
    )
    const aliases = {
      Mario: 'Mario Gallo Bestino',
      Miyako: 'Miyako Arima',
      MonteCristo: 'Monte Cristo',
      Noel: 'Dead Apostle Noel',
    }
    const byChar = new Map()
    for (const row of rows) {
      if (!row.chara) continue
      const wikiName = aliases[row.chara] ?? row.chara
      if (!byChar.has(wikiName)) byChar.set(wikiName, [])
      byChar.get(wikiName).push(row)
    }
    const characters = [...byChar.keys()].sort().map((wikiName) => {
      const id = characterId('mbtl', wikiName)
      const moves = (byChar.get(wikiName) ?? []).map((row, i) =>
        moveRecord({
          id: row.moveId || `${id}-${row.input || i}`,
          name: stripHtml(row.name) || row.input,
          notation: row.input,
          category: categorize(row.input, row.input, row.name),
          startup: row.startup,
          active: row.active,
          recovery: row.recovery,
          onBlock: row.frameAdv,
          damage: row.damage,
          guard: row.guard,
          cancel: row.cancel,
          notes: row.property,
        }),
      )
      return { id, name: wikiName, moves }
    })
    await writeGame('mbtl', source, characters)
  })
}

async function syncUsf4() {
  const api = 'https://wiki.supercombo.gg/api.php'
  const source = 'SuperCombo Wiki Ultra Street Fighter IV character frame-data tables'
  const chars = await cargoAll(fetchJson, api, 'USFIV_CharacterData', 'chara,name')
  const skip = new Set(['Gen (Crane)', 'Gen (Mantis)', 'Hakan (Oiled)', 'Hakan (Unoiled)'])
  const names = [...new Set(chars.map((c) => c.chara).filter((n) => n && !skip.has(n)))]
  const characters = []
  for (const wikiName of names) {
    let parsed = []
    try {
      const wikitext = await parseWikiPage(api, `Ultra Street Fighter IV/${wikiTitle(wikiName)}`)
      parsed = parseUsf4Rows(wikitext)
    } catch (err) {
      console.warn(`USF4 ${wikiName}: ${err.message}`)
    }
    const id = characterId('usf4', wikiName)
    const moves = parsed.map((row, i) =>
      moveRecord({
        id: `${id}-${row.notation || i}`,
        name: row.name,
        notation: row.notation,
        category: categorize(row.name, row.notation, row.name),
        startup: row.startup,
        active: row.active,
        recovery: row.recovery,
        total: row.total,
        onHit: row.onHit,
        onBlock: row.onBlock,
        damage: row.damage,
        guard: row.guard,
        cancel: row.cancel,
        notes: row.notes,
      }),
    )
    characters.push({ id, name: wikiName, moves })
    await sleep(60)
  }
  await writeGame('usf4', source, characters)
}

async function syncUmvc3() {
  const api = 'https://wiki.supercombo.gg/api.php'
  const source = 'SuperCombo Wiki UMVC3 character MoveData / AttackData-UMVC3 templates'
  const chars = await cargoAll(fetchJson, api, 'UMVC3_CharacterData', 'chara')
  const names = [
    ...new Set(
      chars
        .map((c) => c.chara)
        .filter((n) => n && !String(n).includes('(')),
    ),
  ]
  const characters = []
  for (const wikiName of names) {
    let parsed = []
    try {
      const wikitext = await parseWikiPage(api, `UMVC3/${wikiTitle(wikiName)}`)
      parsed = parseUmvc3Moves(wikitext)
    } catch (err) {
      console.warn(`UMvC3 ${wikiName}: ${err.message}`)
    }
    if (parsed.length === 0) {
      try {
        const cargoRows = await cargoAll(
          fetchJson,
          api,
          'UMVC3_FrameData',
          'chara,moveId,moveType,input,name,damage,startup,active,recovery,onHit,onBlock,guard,cancel',
          { where: `chara="${wikiName}"` },
        )
        parsed = cargoRows.map((row) => ({
          name: stripHtml(row.name) || row.input,
          notation: row.input,
          damage: row.damage,
          guard: row.guard,
          startup: row.startup,
          active: row.active,
          recovery: row.recovery,
          onHit: row.onHit,
          onBlock: row.onBlock,
          cancel: row.cancel,
        }))
      } catch (err) {
        console.warn(`UMvC3 cargo ${wikiName}: ${err.message}`)
      }
    }
    const id = characterId('umvc3', wikiName)
    const moves = parsed.map((row, i) =>
      moveRecord({
        id: `${id}-${row.notation || i}`,
        name: row.name,
        notation: row.notation,
        category: categorize(row.notation, row.notation, row.name),
        startup: row.startup,
        active: row.active,
        recovery: row.recovery,
        onHit: row.onHit,
        onBlock: row.onBlock,
        damage: row.damage,
        guard: row.guard,
        cancel: row.cancel,
        notes: row.notes,
      }),
    )
    characters.push({ id, name: wikiName, moves })
    await sleep(60)
  }
  await writeGame('umvc3', source, characters)
}

async function syncMk1() {
  const api = 'https://wiki.supercombo.gg/api.php'
  const source = 'SuperCombo Wiki MK1_FrameData / MK1_CharacterData'
  const chars = await cargoAll(fetchJson, api, 'MK1_CharacterData', 'chara,name')
  const rows = await cargoAll(
    fetchJson,
    api,
    'MK1_FrameData',
    'chara,moveId,moveType,input,name,damage,startup,active,recovery,guard,cancel,hitAdv,blockAdv,notes',
  )
  const byChar = new Map()
  for (const row of rows) {
    if (!row.chara) continue
    const key = String(row.chara).replaceAll('_', ' ')
    if (!byChar.has(key)) byChar.set(key, [])
    byChar.get(key).push(row)
  }
  const seen = new Set()
  const fighterNames = new Set(
    chars
      .map((entry) => entry.name || String(entry.chara || '').replaceAll('_', ' '))
      .filter((name) => name && !/\(Kameo\)/i.test(name)),
  )
  const characters = []
  for (const entry of chars) {
    const wikiName = entry.name || String(entry.chara || '').replaceAll('_', ' ')
    if (!wikiName || seen.has(wikiName)) continue
    seen.add(wikiName)
    const isKameo = /\(Kameo\)/i.test(wikiName)
    const kameoBase = wikiName.replace(/\s*\(Kameo\)\s*$/i, '')
    const keys = isKameo
      ? [
          wikiName,
          `k_${slugify(kameoBase).replaceAll('-', '_')}`,
          ...(fighterNames.has(kameoBase) ? [] : [kameoBase]),
        ]
      : [entry.chara, wikiName, String(entry.chara || '').replaceAll('_', ' ')]
    const matched = keys.flatMap((key) => byChar.get(String(key).replaceAll('_', ' ')) ?? byChar.get(key) ?? [])
    const unique = []
    const ids = new Set()
    for (const row of matched) {
      const stamp = row.moveId || `${row.input}-${row.name}`
      if (ids.has(stamp)) continue
      ids.add(stamp)
      unique.push(row)
    }
    const id = characterId('mk1', wikiName)
    const moves = unique.map((row, i) => {
      const notation = mk1Notation(row.input)
      return moveRecord({
        id: row.moveId || `${id}-${i}`,
        name: stripHtml(row.name) || notation,
        notation,
        category: categorize(row.moveType, notation, row.name),
        startup: row.startup,
        active: row.active,
        recovery: row.recovery,
        onHit: row.hitAdv,
        onBlock: row.blockAdv,
        damage: row.damage,
        guard: Array.isArray(row.guard) ? row.guard.join(', ') : row.guard,
        cancel: Array.isArray(row.cancel) ? row.cancel.join(', ') : row.cancel,
        notes: row.notes,
      })
    })
    characters.push({ id, name: wikiName, moves })
  }
  await writeGame('mk1', source, characters)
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
    ['bbcf', syncBbcf],
    ['mbtl', syncMbtl],
    ['dbfz', syncDbfz],
    ['umvc3', syncUmvc3],
    ['usf4', syncUsf4],
    ['mk1', syncMk1],
    ['tokon', syncTokon],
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
