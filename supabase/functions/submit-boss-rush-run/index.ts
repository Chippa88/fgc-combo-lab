import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.89.0'

const HANDLE_RE = /^[A-Za-z0-9 _.-]{1,24}$/
const RATE_WINDOW_MS = 60_000
const RATE_MAX = 8

const hits = new Map<string, number[]>()

function sanitizeHandle(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const handle = raw.trim().slice(0, 24)
  return HANDLE_RE.test(handle) ? handle : null
}

function inRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

function rateLimited(userId: string): boolean {
  const now = Date.now()
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < RATE_WINDOW_MS)
  if (recent.length >= RATE_MAX) {
    hits.set(userId, recent)
    return true
  }
  recent.push(now)
  hits.set(userId, recent)
  return false
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'POST required' }), { status: 405 })
  }

  const auth = req.headers.get('Authorization') ?? ''
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    { global: { headers: { Authorization: auth } } },
  )
  const { data: userData, error: userError } = await supabase.auth.getUser()
  if (userError || !userData.user) {
    return new Response(JSON.stringify({ error: 'Sign in required' }), { status: 401 })
  }
  if (rateLimited(userData.user.id)) {
    return new Response(JSON.stringify({ error: 'Too many submissions' }), { status: 429 })
  }

  const body = await req.json()
  const handle = sanitizeHandle(body.handle)
  const stages = typeof body.stages === 'number' ? body.stages : 1
  const floor = Math.max(500, stages * 400)
  if (!handle) {
    return new Response(JSON.stringify({ error: 'Invalid handle' }), { status: 400 })
  }
  if (!inRange(body.completion_ms, floor, 6 * 60 * 60 * 1000)) {
    return new Response(JSON.stringify({ error: 'Implausible completion time' }), { status: 400 })
  }
  if (!inRange(body.consistency_pct, 0, 100) || !inRange(body.perfect_pct ?? 0, 0, 100)) {
    return new Response(JSON.stringify({ error: 'Percent out of range' }), { status: 400 })
  }
  if (!inRange(body.attempts ?? 0, 0, 10_000)) {
    return new Response(JSON.stringify({ error: 'Invalid attempts' }), { status: 400 })
  }

  const service = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  )
  const { error } = await service.from('boss_rush_runs').insert({
    user_id: userData.user.id,
    handle,
    gauntlet_id: String(body.gauntlet_id ?? '').slice(0, 80),
    run_date: body.run_date,
    completion_ms: body.completion_ms,
    consistency_pct: body.consistency_pct,
    perfect_pct: body.perfect_pct ?? 0,
    attempts: body.attempts ?? 0,
    controller_type: String(body.controller_type ?? 'Hitbox').slice(0, 24),
    socd_mode: String(body.socd_mode ?? 'neutral').slice(0, 24),
    integrity_verified: Boolean(body.integrity_verified),
    integrity_summary: String(body.integrity_summary ?? '').slice(0, 80),
  })
  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 400 })
  }
  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
