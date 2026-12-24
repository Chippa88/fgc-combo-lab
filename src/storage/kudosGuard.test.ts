import { describe, expect, it } from 'vitest'
import { canSendKudos, emptyCommunityState, sendLocalKudos } from './community'

describe('self-kudos guard', () => {
  it('disallows sending kudos to your own profile', () => {
    expect(canSendKudos('PLAYER', 'PLAYER')).toBe(false)
    expect(canSendKudos('player', 'PLAYER')).toBe(false)
    expect(canSendKudos('PLAYER', 'RIVAL')).toBe(true)
  })

  it('does not record a self-targeted kudos row', () => {
    const state = emptyCommunityState()
    const next = sendLocalKudos(state, {
      senderId: state.localUserId,
      senderHandle: 'PLAYER',
      recipientId: state.localUserId,
      recipientHandle: 'PLAYER',
      targetKind: 'profile',
      targetId: state.localUserId,
      badgeType: 'ggs',
      privateNote: 'Nice work',
    })
    expect(next.kudos).toHaveLength(0)
  })
})
