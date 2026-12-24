import { getSupabase } from './cloud'
import {
  isHttpsUrl,
  isKudosBadgeId,
  type CustomComboRecord,
  type KudosBadgeId,
  type KudosRecord,
  type TournamentResult,
} from './community'
import type { GameId } from '../engine/types'

export async function cloudListPublicCombos(handle: string): Promise<CustomComboRecord[] | null> {
  const supabase = await getSupabase()
  if (!supabase) return null
  const { data: profiles } = await supabase.from('profiles').select('id, handle').ilike('handle', handle).limit(1)
  const owner = profiles?.[0]
  if (!owner) return []
  const { data, error } = await supabase
    .from('custom_combos')
    .select('id, owner_id, game_id, character_id, name, notation, is_public, created_at')
    .eq('owner_id', owner.id)
    .eq('is_public', true)
  if (error || !data) return []
  return data.map((row) => ({
    id: row.id,
    ownerId: row.owner_id,
    ownerHandle: owner.handle,
    gameId: row.game_id as GameId,
    characterId: row.character_id,
    name: row.name,
    notation: row.notation,
    isPublic: row.is_public,
    createdAt: row.created_at,
  }))
}

export async function cloudSaveCombo(combo: CustomComboRecord): Promise<void> {
  const supabase = await getSupabase()
  if (!supabase) return
  const { data } = await supabase.auth.getUser()
  if (!data.user) return
  await supabase.from('custom_combos').upsert({
    id: combo.id,
    owner_id: data.user.id,
    game_id: combo.gameId,
    character_id: combo.characterId,
    name: combo.name,
    notation: combo.notation,
    is_public: combo.isPublic,
  })
}

export async function cloudListTournaments(handle: string): Promise<TournamentResult[] | null> {
  const supabase = await getSupabase()
  if (!supabase) return null
  const { data: profiles } = await supabase.from('profiles').select('id, handle').ilike('handle', handle).limit(1)
  const owner = profiles?.[0]
  if (!owner) return []
  const { data } = await supabase
    .from('tournament_results')
    .select('id, owner_id, event_name, game_id, placement, event_date, url')
    .eq('owner_id', owner.id)
    .order('event_date', { ascending: false })
  return (data ?? []).map((row) => ({
    id: row.id,
    ownerId: row.owner_id,
    ownerHandle: owner.handle,
    eventName: row.event_name,
    gameId: row.game_id as GameId,
    placement: row.placement,
    eventDate: row.event_date,
    url: row.url ?? '',
  }))
}

export async function cloudSaveTournament(row: TournamentResult): Promise<string | null> {
  if (!isHttpsUrl(row.url)) return 'Tournament links must use https://'
  const supabase = await getSupabase()
  if (!supabase) return null
  const { data } = await supabase.auth.getUser()
  if (!data.user) return null
  const { error } = await supabase.from('tournament_results').insert({
    owner_id: data.user.id,
    event_name: row.eventName,
    game_id: row.gameId,
    placement: row.placement,
    event_date: row.eventDate,
    url: row.url || null,
  })
  return error?.message ?? null
}

export async function cloudPublicKudos(
  handle: string,
): Promise<Partial<Record<KudosBadgeId, number>> | null> {
  const supabase = await getSupabase()
  if (!supabase) return null
  const { data: profiles } = await supabase.from('profiles').select('id').ilike('handle', handle).limit(1)
  const owner = profiles?.[0]
  if (!owner) return {}
  const { data } = await supabase
    .from('kudos_public_counts')
    .select('badge_type, badge_count')
    .eq('recipient_id', owner.id)
    .eq('target_kind', 'profile')
  const counts: Partial<Record<KudosBadgeId, number>> = {}
  for (const row of data ?? []) {
    if (isKudosBadgeId(row.badge_type)) counts[row.badge_type] = row.badge_count
  }
  return counts
}

export async function cloudSendKudos(input: {
  recipientHandle: string
  targetKind: 'profile' | 'combo'
  targetId: string
  badgeType: KudosBadgeId
  privateNote?: string
}): Promise<string | null> {
  const supabase = await getSupabase()
  if (!supabase) return null
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) return 'Sign in to send a badge'
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id')
    .ilike('handle', input.recipientHandle)
    .limit(1)
  const recipient = profiles?.[0]
  if (!recipient) return 'Player not found'
  const note = input.privateNote?.trim().slice(0, 240) || null
  const { error } = await supabase.from('kudos_badges').insert({
    sender_id: userData.user.id,
    recipient_id: recipient.id,
    target_kind: input.targetKind,
    target_id: input.targetId,
    badge_type: input.badgeType,
    private_note: note,
  })
  return error?.message ?? null
}

export async function cloudInbox(): Promise<KudosRecord[] | null> {
  const supabase = await getSupabase()
  if (!supabase) return null
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) return []
  const { data: muted } = await supabase.from('muted_senders').select('sender_id').eq('recipient_id', userData.user.id)
  const mutedIds = new Set((muted ?? []).map((m) => m.sender_id))
  const { data } = await supabase
    .from('kudos_badges')
    .select('id, sender_id, recipient_id, target_kind, target_id, badge_type, private_note, hidden, created_at')
    .eq('recipient_id', userData.user.id)
    .order('created_at', { ascending: false })
  return (data ?? [])
    .filter((row) => !mutedIds.has(row.sender_id))
    .map((row) => ({
      id: row.id,
      senderId: row.sender_id,
      senderHandle: row.sender_id.slice(0, 8),
      recipientId: row.recipient_id,
      recipientHandle: '',
      targetKind: row.target_kind,
      targetId: row.target_id,
      badgeType: row.badge_type,
      privateNote: row.hidden ? null : row.private_note,
      hidden: row.hidden,
      createdAt: row.created_at,
    }))
}

export async function cloudHideNote(id: string): Promise<void> {
  const supabase = await getSupabase()
  if (!supabase) return
  await supabase.from('kudos_badges').update({ hidden: true }).eq('id', id)
}

export async function cloudMuteSender(senderId: string): Promise<void> {
  const supabase = await getSupabase()
  if (!supabase) return
  const { data } = await supabase.auth.getUser()
  if (!data.user) return
  await supabase.from('muted_senders').upsert({ recipient_id: data.user.id, sender_id: senderId })
}
