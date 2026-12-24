export type MasteryTierId = 'none' | 'bronze' | 'silver' | 'gold' | 'blue'

export interface MasteryTier {
  id: MasteryTierId
  label: string
  stealth: string
}

export function masteryTier(connectedPct: number, justFramePct: number): MasteryTier {
  if (connectedPct >= 100 && justFramePct >= 100) {
    return { id: 'blue', label: 'Blue Spark', stealth: 'Tier 4' }
  }
  if (connectedPct >= 100) return { id: 'gold', label: 'Arcade Gold', stealth: 'Tier 3' }
  if (connectedPct >= 50) return { id: 'silver', label: 'Silver', stealth: 'Tier 2' }
  if (connectedPct >= 25) return { id: 'bronze', label: 'Bronze', stealth: 'Tier 1' }
  return { id: 'none', label: 'Unranked', stealth: 'Open' }
}
