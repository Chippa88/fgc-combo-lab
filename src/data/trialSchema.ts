import type { TrialDef, TrialTier } from '../engine/types'

export const TRIAL_TIERS: TrialTier[] = ['bronze', 'silver', 'gold', 'master']

export function isTrialTier(value: unknown): value is TrialTier {
  return value === 'bronze' || value === 'silver' || value === 'gold' || value === 'master'
}

export function readOptionalTrialMeta(input: {
  tier?: unknown
  role?: unknown
  patchVersion?: unknown
  sourceUrl?: unknown
}): Pick<TrialDef, 'tier' | 'role' | 'patchVersion' | 'sourceUrl'> {
  const meta: Pick<TrialDef, 'tier' | 'role' | 'patchVersion' | 'sourceUrl'> = {}
  if (input.tier !== undefined) {
    if (!isTrialTier(input.tier)) throw new Error(`Invalid trial tier: ${String(input.tier)}`)
    meta.tier = input.tier
  }
  if (input.role !== undefined) {
    if (typeof input.role !== 'string' || !input.role.trim()) throw new Error('Invalid trial role')
    meta.role = input.role
  }
  if (input.patchVersion !== undefined) {
    if (typeof input.patchVersion !== 'string' || !input.patchVersion.trim()) {
      throw new Error('Invalid trial patchVersion')
    }
    meta.patchVersion = input.patchVersion
  }
  if (input.sourceUrl !== undefined) {
    if (typeof input.sourceUrl !== 'string' || !/^https?:\/\//.test(input.sourceUrl)) {
      throw new Error('Invalid trial sourceUrl')
    }
    meta.sourceUrl = input.sourceUrl
  }
  return meta
}

export function trialHasOptionalMeta(trial: TrialDef): boolean {
  return Boolean(trial.tier || trial.role || trial.patchVersion || trial.sourceUrl)
}
