import type { Session, SupabaseClient, User } from '@supabase/supabase-js'
import { appBaseHref } from '../data/publicUrl'
import type { GameId } from '../engine/types'
import {
  loadMastery,
  loadMasteryBaseline,
  mergeMastery,
  saveMastery,
  saveMasteryBaseline,
  type ControllerType,
  type MasteryEntryType,
  type MasteryRecord,
  type MasteryState,
} from './mastery'
import { loadProfile, saveProfile, type PlayerProfile } from './leaderboard'

export interface CloudProfile {
  id: string
  handle: string
  avatar_url: string | null
  controller_badge: string
}

export interface AuthSnapshot {
  configured: boolean
  session: Session | null
  user: User | null
}

const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
const anon =
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  ''

export function isSupabaseConfigured(): boolean {
  return Boolean(url && anon)
}

let client: SupabaseClient | null = null

export async function getSupabase(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured()) return null
  if (!client) {
    const { createClient } = await import('@supabase/supabase-js')
    client = createClient(url, anon, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  }
  return client
}

export async function getAuthSnapshot(): Promise<AuthSnapshot> {
  const supabase = await getSupabase()
  if (!supabase) return { configured: false, session: null, user: null }
  const { data } = await supabase.auth.getSession()
  return { configured: true, session: data.session, user: data.session?.user ?? null }
}

export async function signInWithProvider(provider: 'google' | 'github' | 'discord') {
  const supabase = await getSupabase()
  if (!supabase) throw new Error('Supabase is not configured')
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: appBaseHref() },
  })
  if (error) throw error
}

export async function signInWithMagicLink(email: string) {
  const supabase = await getSupabase()
  if (!supabase) throw new Error('Supabase is not configured')
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: appBaseHref() },
  })
  if (error) throw error
}

export async function signOutCloud() {
  const supabase = await getSupabase()
  if (!supabase) return
  await supabase.auth.signOut()
}

export async function ensureCloudProfile(user: User, profile: PlayerProfile): Promise<void> {
  const supabase = await getSupabase()
  if (!supabase) return
  const handle = profile.tag || user.email?.split('@')[0] || 'PLAYER'
  await supabase.from('profiles').upsert({
    id: user.id,
    handle: handle.slice(0, 24),
    avatar_url: (user.user_metadata?.avatar_url as string | undefined) ?? null,
    controller_badge: profile.controller,
    updated_at: new Date().toISOString(),
  })
}

export async function pullCloudProfile(userId: string): Promise<CloudProfile | null> {
  const supabase = await getSupabase()
  if (!supabase) return null
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  return (data as CloudProfile | null) ?? null
}

interface MasteryRow {
  user_id: string
  game_id: string
  character_id: string
  entry_id: string
  entry_type: MasteryEntryType
  attempts: number
  clears: number
  perfect_clears: number
  best_streak: number
  controller_type: string
  updated_at: string
}

function rowToRecord(row: MasteryRow): MasteryRecord {
  return {
    gameId: row.game_id as GameId,
    characterId: row.character_id,
    entryId: row.entry_id,
    entryType: row.entry_type,
    attempts: row.attempts,
    clears: row.clears,
    perfectClears: row.perfect_clears,
    bestStreak: row.best_streak,
    streak: 0,
    lastClearedAt: row.updated_at,
    controllerType: (row.controller_type as ControllerType) || 'Hitbox',
  }
}

export class CloudProgressSync {
  async pull(): Promise<MasteryState> {
    const supabase = await getSupabase()
    if (!supabase) return {}
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return {}
    const { data, error } = await supabase.from('move_mastery').select('*').eq('user_id', auth.user.id)
    if (error || !data) return {}
    const remote: MasteryState = {}
    for (const row of data as MasteryRow[]) {
      const record = rowToRecord(row)
      remote[`${record.gameId}:${record.characterId}:${record.entryType}:${record.entryId}`] = record
    }
    return remote
  }

  async push(state: MasteryState): Promise<void> {
    const supabase = await getSupabase()
    if (!supabase) return
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return
    const rows = Object.values(state).map((record) => ({
      user_id: auth.user!.id,
      game_id: record.gameId,
      character_id: record.characterId,
      entry_id: record.entryId,
      entry_type: record.entryType,
      attempts: record.attempts,
      clears: record.clears,
      perfect_clears: record.perfectClears,
      best_streak: record.bestStreak,
      controller_type: record.controllerType,
      updated_at: record.lastClearedAt ?? new Date().toISOString(),
    }))
    if (rows.length === 0) return
    await supabase.from('move_mastery').upsert(rows, {
      onConflict: 'user_id,game_id,character_id,entry_id,entry_type',
    })
  }

  async mergeAndSync(): Promise<MasteryState> {
    const local = loadMastery()
    if (!isSupabaseConfigured()) return local
    try {
      const remote = await this.pull()
      const merged = mergeMastery(local, remote, loadMasteryBaseline())
      saveMastery(merged)
      await this.push(merged)
      saveMasteryBaseline(merged)
      const supabase = await getSupabase()
      const user = (await supabase?.auth.getUser())?.data.user
      if (user) {
        const profile = loadProfile()
        const cloud = await pullCloudProfile(user.id)
        if (cloud) {
          saveProfile({
            tag: cloud.handle || profile.tag,
            controller: cloud.controller_badge || profile.controller,
          })
        } else {
          await ensureCloudProfile(user, profile)
        }
      }
      return merged
    } catch {
      return local
    }
  }
}

export const cloudProgressSync = new CloudProgressSync()
