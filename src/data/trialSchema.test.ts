import { describe, expect, it } from 'vitest'
import { BNB_TRACKS } from './bnbTracks'
import { resolveBnbTrial } from './resolveTracks'
import { readOptionalTrialMeta, TRIAL_TIERS } from './trialSchema'
import { getGame } from './games'
import type { TrialDef } from '../engine/types'

describe('tiered BnB trial schema', () => {
  it('keeps existing trials valid when optional tier fields are absent', () => {
    const entry = BNB_TRACKS.sf6[0]
    expect(entry?.tier).toBeUndefined()
    const resolved = resolveBnbTrial(getGame('sf6'), entry!, [])
    expect(resolved.trial.tier).toBeUndefined()
    expect(resolved.trial.steps.length).toBeGreaterThan(0)
  })

  it('accepts optional bronze/silver/gold/master metadata', () => {
    expect(TRIAL_TIERS).toEqual(['bronze', 'silver', 'gold', 'master'])
    const meta = readOptionalTrialMeta({
      tier: 'gold',
      role: 'Corner / Punish / Cashout',
      patchVersion: 'SF6 2026-12-17',
      sourceUrl: 'https://wiki.supercombo.gg/w/Street_Fighter_6',
    })
    const trial: TrialDef = {
      id: 'schema-gold',
      name: 'Gold route',
      difficulty: 'BnB',
      summary: 'Schema probe',
      steps: [],
      ...meta,
    }
    expect(trial.tier).toBe('gold')
    expect(trial.role).toMatch(/Corner/)
    expect(trial.patchVersion).toContain('2026')
    expect(trial.sourceUrl).toMatch(/^https:/)
  })

  it('rejects unknown tier labels', () => {
    expect(() => readOptionalTrialMeta({ tier: 'platinum' })).toThrow(/Invalid trial tier/)
  })
})
