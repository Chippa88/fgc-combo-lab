import type { GameId } from '../engine/types'
import { GAME_IDS } from '../engine/types'
import { appBaseHref } from '../data/publicUrl'

export type KudosBadgeId =
  | 'ggs'
  | 'lab-monster'
  | 'clean-execution'
  | 'optimal-tech'
  | 'helpful-coach'
  | 'tournament-grinder'
  | 'clutch'
  | 'respect'

export interface KudosBadgeDef {
  id: KudosBadgeId
  label: string
  stealth: string
  glyph: string
}

export const KUDOS_CATALOG: KudosBadgeDef[] = [
  { id: 'ggs', label: 'GGs', stealth: 'Mark A', glyph: 'GG' },
  { id: 'lab-monster', label: 'Lab Monster', stealth: 'Mark B', glyph: 'LAB' },
  { id: 'clean-execution', label: 'Clean Execution', stealth: 'Mark C', glyph: 'CLN' },
  { id: 'optimal-tech', label: 'Optimal Tech', stealth: 'Mark D', glyph: 'OPT' },
  { id: 'helpful-coach', label: 'Helpful Coach', stealth: 'Mark E', glyph: 'COA' },
  { id: 'tournament-grinder', label: 'Tournament Grinder', stealth: 'Mark F', glyph: 'TRN' },
  { id: 'clutch', label: 'Clutch', stealth: 'Mark G', glyph: 'CLT' },
  { id: 'respect', label: 'Respect', stealth: 'Mark H', glyph: 'RSP' },
]

export const KUDOS_IDS = KUDOS_CATALOG.map((b) => b.id)

export interface CustomComboRecord {
  id: string
  ownerId: string
  ownerHandle: string
  gameId: GameId
  characterId: string
  name: string
  notation: string
  isPublic: boolean
  createdAt: string
}

export interface TournamentResult {
  id: string
  ownerId: string
  ownerHandle: string
  eventName: string
  gameId: GameId
  placement: string
  eventDate: string
  url: string
}

export interface KudosRecord {
  id: string
  senderId: string
  senderHandle: string
  recipientId: string
  recipientHandle: string
  targetKind: 'profile' | 'combo'
  targetId: string
  badgeType: KudosBadgeId
  privateNote: string | null
  hidden: boolean
  createdAt: string
}

export interface CommunityState {
  localUserId: string
  combos: CustomComboRecord[]
  tournaments: TournamentResult[]
  kudos: KudosRecord[]
  muted: Record<string, string[]>
}

const KEY = 'combo-lab-community'
export const LOCAL_USER_ID = 'local-player'
export const DEMO_PEER_ID = 'demo-lab-partner'
export const DEMO_PEER_HANDLE = 'LABPARTNER'

export function emptyCommunityState(): CommunityState {
  return {
    localUserId: LOCAL_USER_ID,
    combos: [],
    tournaments: [],
    kudos: [],
    muted: {},
  }
}

export function isHttpsUrl(url: string): boolean {
  const trimmed = url.trim()
  if (!trimmed) return true
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function isKudosBadgeId(value: string): value is KudosBadgeId {
  return KUDOS_IDS.includes(value as KudosBadgeId)
}

export function loadCommunity(): CommunityState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return seedDemo(emptyCommunityState())
    const parsed = JSON.parse(raw) as CommunityState
    return {
      ...emptyCommunityState(),
      ...parsed,
      combos: parsed.combos ?? [],
      tournaments: parsed.tournaments ?? [],
      kudos: parsed.kudos ?? [],
      muted: parsed.muted ?? {},
    }
  } catch {
    return seedDemo(emptyCommunityState())
  }
}

export function saveCommunity(state: CommunityState) {
  localStorage.setItem(KEY, JSON.stringify(state))
}

function seedDemo(state: CommunityState): CommunityState {
  if (state.kudos.length || state.combos.length) return state
  return {
    ...state,
    combos: [
      {
        id: 'demo-public-bnb',
        ownerId: DEMO_PEER_ID,
        ownerHandle: DEMO_PEER_HANDLE,
        gameId: 'sf6',
        characterId: 'ryu',
        name: 'Demo meter dump',
        notation: '2MK > DR > 5HP > 236MK',
        isPublic: true,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
    ],
    kudos: [
      {
        id: 'demo-kudos-1',
        senderId: DEMO_PEER_ID,
        senderHandle: DEMO_PEER_HANDLE,
        recipientId: LOCAL_USER_ID,
        recipientHandle: 'PLAYER',
        targetKind: 'profile',
        targetId: LOCAL_USER_ID,
        badgeType: 'lab-monster',
        privateNote: 'Clean anti-air confirm — delay the last hit by 1f.',
        hidden: false,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
    ],
  }
}

export function upsertCombo(state: CommunityState, combo: CustomComboRecord): CommunityState {
  const rest = state.combos.filter((c) => c.id !== combo.id)
  return { ...state, combos: [combo, ...rest] }
}

export function deleteCombo(state: CommunityState, ownerId: string, id: string): CommunityState {
  return {
    ...state,
    combos: state.combos.filter((c) => !(c.id === id && c.ownerId === ownerId)),
  }
}

export function publicCombosFor(state: CommunityState, handle: string): CustomComboRecord[] {
  const needle = handle.trim().toLowerCase()
  return state.combos.filter((c) => c.isPublic && c.ownerHandle.toLowerCase() === needle)
}

export function addTournament(
  state: CommunityState,
  row: TournamentResult,
): { state: CommunityState; error?: string } {
  if (!row.eventName.trim() || !row.placement.trim() || !row.eventDate) {
    return { state, error: 'Event, placement, and date are required' }
  }
  if (!GAME_IDS.includes(row.gameId)) return { state, error: 'Unknown game' }
  if (!isHttpsUrl(row.url)) return { state, error: 'Tournament links must use https://' }
  return { state: { ...state, tournaments: [row, ...state.tournaments] } }
}

export function tournamentsFor(state: CommunityState, handle: string): TournamentResult[] {
  const needle = handle.trim().toLowerCase()
  return state.tournaments.filter((t) => t.ownerHandle.toLowerCase() === needle)
}

export function canSendKudos(ownHandle: string, targetHandle: string): boolean {
  return ownHandle.trim().toLowerCase() !== targetHandle.trim().toLowerCase()
}

export function sendLocalKudos(
  state: CommunityState,
  input: Omit<KudosRecord, 'id' | 'hidden' | 'createdAt' | 'privateNote'> & { privateNote?: string | null },
): CommunityState {
  if (!isKudosBadgeId(input.badgeType)) return state
  if (!canSendKudos(input.senderHandle, input.recipientHandle)) return state
  const note = input.privateNote?.trim() ?? ''
  const row: KudosRecord = {
    ...input,
    id: `kudos-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    privateNote: note ? note.slice(0, 240) : null,
    hidden: false,
    createdAt: new Date().toISOString(),
  }
  return { ...state, kudos: [row, ...state.kudos] }
}

export function receiveLocalKudos(state: CommunityState, row: KudosRecord): CommunityState {
  return { ...state, kudos: [row, ...state.kudos.filter((k) => k.id !== row.id)] }
}

export function publicKudosCounts(
  state: CommunityState,
  recipientId: string,
  targetKind?: 'profile' | 'combo',
  targetId?: string,
): Record<KudosBadgeId, number> {
  const counts = Object.fromEntries(KUDOS_IDS.map((id) => [id, 0])) as Record<KudosBadgeId, number>
  for (const row of state.kudos) {
    if (row.recipientId !== recipientId) continue
    if (targetKind && row.targetKind !== targetKind) continue
    if (targetId && row.targetId !== targetId) continue
    counts[row.badgeType] += 1
  }
  return counts
}

export function publicKudosCountsByHandle(
  state: CommunityState,
  handle: string,
): Record<KudosBadgeId, number> {
  const needle = handle.trim().toLowerCase()
  const counts = Object.fromEntries(KUDOS_IDS.map((id) => [id, 0])) as Record<KudosBadgeId, number>
  for (const row of state.kudos) {
    if (row.recipientHandle.toLowerCase() !== needle) continue
    counts[row.badgeType] += 1
  }
  return counts
}

export function visibleInbox(state: CommunityState, recipientId: string): KudosRecord[] {
  const muted = new Set(state.muted[recipientId] ?? [])
  return state.kudos
    .filter((row) => row.recipientId === recipientId && !muted.has(row.senderId))
    .map((row) => ({
      ...row,
      privateNote: row.hidden ? null : row.privateNote,
    }))
}

export function hideKudosNote(state: CommunityState, recipientId: string, id: string): CommunityState {
  return {
    ...state,
    kudos: state.kudos.map((row) =>
      row.id === id && row.recipientId === recipientId ? { ...row, hidden: true, privateNote: row.privateNote } : row,
    ),
  }
}

export function muteSender(state: CommunityState, recipientId: string, senderId: string): CommunityState {
  const prev = new Set(state.muted[recipientId] ?? [])
  prev.add(senderId)
  return { ...state, muted: { ...state.muted, [recipientId]: [...prev] } }
}

export function readProfileFromLocation(search = window.location.search): string | null {
  const handle = new URLSearchParams(search).get('profile')
  return handle?.trim() || null
}

export function profileShareUrl(
  handle: string,
  origin = window.location.origin,
  pathname = window.location.pathname,
): string {
  const url = new URL(appBaseHref(origin, pathname))
  url.searchParams.set('profile', handle)
  return url.toString()
}
