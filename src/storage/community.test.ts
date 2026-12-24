import { describe, expect, it } from 'vitest'
import {
  KUDOS_CATALOG,
  emptyCommunityState,
  hideKudosNote,
  isHttpsUrl,
  muteSender,
  publicKudosCounts,
  receiveLocalKudos,
  sendLocalKudos,
  visibleInbox,
} from './community'

describe('positive-only kudos and tournament URL rules', () => {
  it('accepts only https tournament links', () => {
    expect(isHttpsUrl('https://www.start.gg/tournament/evo')).toBe(true)
    expect(isHttpsUrl('http://challonge.com/x')).toBe(false)
    expect(isHttpsUrl('javascript:alert(1)')).toBe(false)
    expect(isHttpsUrl('')).toBe(true)
  })

  it('exposes only public badge counts and keeps notes private', () => {
    let state = emptyCommunityState()
    state = sendLocalKudos(state, {
      senderId: 'a',
      senderHandle: 'AAA',
      recipientId: 'b',
      recipientHandle: 'BBB',
      targetKind: 'profile',
      targetId: 'b',
      badgeType: 'ggs',
      privateNote: 'Nice anti-air confirm, delay the last hit 1f.',
    })
    const counts = publicKudosCounts(state, 'b')
    expect(counts.ggs).toBe(1)
    expect(JSON.stringify(counts)).not.toContain('anti-air')
    const inbox = visibleInbox(state, 'b')
    expect(inbox[0]?.privateNote).toContain('anti-air')
    expect(visibleInbox(state, 'a')).toEqual([])
  })

  it('lets the recipient hide a note and mute a sender without removing public counts', () => {
    let state = emptyCommunityState()
    state = receiveLocalKudos(state, {
      id: 'k1',
      senderId: 'a',
      senderHandle: 'AAA',
      recipientId: 'me',
      recipientHandle: 'ME',
      targetKind: 'profile',
      targetId: 'me',
      badgeType: 'respect',
      privateNote: 'Keep drilling the late cancel.',
      hidden: false,
      createdAt: '2026-12-24T00:00:00.000Z',
    })
    state = hideKudosNote(state, 'me', 'k1')
    expect(visibleInbox(state, 'me')[0]?.privateNote).toBeNull()
    state = muteSender(state, 'me', 'a')
    expect(visibleInbox(state, 'me')).toEqual([])
    expect(publicKudosCounts(state, 'me').respect).toBe(1)
  })

  it('only allows the curated positive catalog', () => {
    expect(KUDOS_CATALOG.map((b) => b.id)).toEqual([
      'ggs',
      'lab-monster',
      'clean-execution',
      'optimal-tech',
      'helpful-coach',
      'tournament-grinder',
      'clutch',
      'respect',
    ])
  })
})
