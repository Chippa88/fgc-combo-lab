import { getSupabase, isSupabaseConfigured } from './cloud'
import {
  localLeaderboardAdapter,
  type LeaderboardAdapter,
  type LeaderboardEntry,
  type LeaderboardQuery,
} from './leaderboard'

interface RunRow {
  id: string
  user_id: string
  handle: string
  gauntlet_id: string
  run_date: string
  completion_ms: number
  consistency_pct: number
  perfect_pct: number
  attempts: number
  controller_type: string
  socd_mode: string
  integrity_verified: boolean
  integrity_summary: string
  created_at: string
}

function toEntry(row: RunRow, metric: LeaderboardQuery['metric']): LeaderboardEntry {
  return {
    id: row.id,
    boardId: row.gauntlet_id,
    metric,
    tag: row.handle,
    controller: row.controller_type,
    date: row.run_date,
    timeMs: row.completion_ms,
    attempts: row.attempts,
    cleanClears: 0,
    stages: 0,
    consistency: row.consistency_pct,
    rules: 'standard',
    perfectPct: row.perfect_pct,
    socdMode: row.socd_mode,
    integrityVerified: row.integrity_verified,
    integritySummary: row.integrity_summary,
  }
}

export class SupabaseLeaderboardAdapter implements LeaderboardAdapter {
  async list(query: LeaderboardQuery): Promise<LeaderboardEntry[]> {
    const local = await localLeaderboardAdapter.list(query)
    const supabase = await getSupabase()
    if (!supabase || !isSupabaseConfigured()) return local
    try {
      const order = query.metric === 'time' ? 'completion_ms' : 'consistency_pct'
      const ascending = query.metric === 'time'
      const { data, error } = await supabase
        .from('boss_rush_runs')
        .select('*')
        .eq('gauntlet_id', query.boardId)
        .order(order, { ascending })
        .limit(25)
      if (error || !data) return local
      const remote = (data as RunRow[]).map((row) => toEntry(row, query.metric))
      const seen = new Set(remote.map((r) => `${r.tag}:${r.timeMs}:${r.date}`))
      const merged = [...remote]
      for (const row of local) {
        const key = `${row.tag}:${row.timeMs}:${row.date}`
        if (!seen.has(key)) merged.push(row)
      }
      return merged.sort((a, b) => {
        if (query.metric === 'time') return a.timeMs - b.timeMs || a.attempts - b.attempts
        return b.consistency - a.consistency || a.attempts - b.attempts || a.timeMs - b.timeMs
      })
    } catch {
      return local
    }
  }

  async submit(entry: LeaderboardEntry): Promise<LeaderboardEntry[]> {
    await localLeaderboardAdapter.submit(entry)
    const supabase = await getSupabase()
    if (!supabase) return this.list({ boardId: entry.boardId, metric: entry.metric })
    try {
      const { data: auth } = await supabase.auth.getUser()
      if (auth.user && entry.metric === 'time') {
        const { error } = await supabase.functions.invoke('submit-boss-rush-run', {
          body: {
            handle: entry.tag,
            gauntlet_id: entry.boardId,
            run_date: entry.date,
            completion_ms: entry.timeMs,
            consistency_pct: entry.consistency,
            perfect_pct: entry.perfectPct ?? 0,
            attempts: entry.attempts,
            stages: entry.stages,
            controller_type: entry.controller,
            socd_mode: entry.socdMode ?? 'neutral',
            integrity_verified: Boolean(entry.integrityVerified),
            integrity_summary: entry.integritySummary ?? '',
          },
        })
        if (error) {
          // Direct insert is revoked after 002_hardening.sql; keep the local run.
        }
      }
    } catch {
      // Local-first: a cloud miss still keeps the run on this machine.
    }
    return this.list({ boardId: entry.boardId, metric: entry.metric })
  }
}

export function createLeaderboardAdapter(): LeaderboardAdapter {
  if (isSupabaseConfigured()) return new SupabaseLeaderboardAdapter()
  return localLeaderboardAdapter
}
