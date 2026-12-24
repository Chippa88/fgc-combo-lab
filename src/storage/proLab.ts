import type { PlayerSide } from '../engine/sides'
import type { PracticeSpeed } from '../engine/practiceSpeed'
import {
  emptyHitConfirmStats,
  type HitConfirmStats,
} from '../engine/hitConfirm'

export interface ProLabSettings {
  side: PlayerSide
  alternateSides: boolean
  practiceSpeed: PracticeSpeed
  hitConfirm: boolean
  rhythm: boolean
}

export interface SideStreaks {
  p1: number
  p2: number
}

const KEY = 'combo-lab-pro-lab'
const HIT_KEY = 'combo-lab-hit-confirm'
const SIDE_KEY = 'combo-lab-side-streaks'

export const DEFAULT_PRO_LAB: ProLabSettings = {
  side: 'p1',
  alternateSides: false,
  practiceSpeed: 100,
  hitConfirm: false,
  rhythm: false,
}

export function loadProLab(): ProLabSettings {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...DEFAULT_PRO_LAB }
    const parsed = JSON.parse(raw) as Partial<ProLabSettings>
    const speed = parsed.practiceSpeed
    return {
      side: parsed.side === 'p2' ? 'p2' : 'p1',
      alternateSides: Boolean(parsed.alternateSides),
      practiceSpeed: speed === 50 || speed === 75 ? speed : 100,
      hitConfirm: Boolean(parsed.hitConfirm),
      rhythm: Boolean(parsed.rhythm),
    }
  } catch {
    return { ...DEFAULT_PRO_LAB }
  }
}

export function saveProLab(settings: ProLabSettings) {
  localStorage.setItem(KEY, JSON.stringify(settings))
}

export function loadHitConfirmStats(): HitConfirmStats {
  try {
    const raw = localStorage.getItem(HIT_KEY)
    if (!raw) return emptyHitConfirmStats()
    return { ...emptyHitConfirmStats(), ...JSON.parse(raw) }
  } catch {
    return emptyHitConfirmStats()
  }
}

export function saveHitConfirmStats(stats: HitConfirmStats) {
  localStorage.setItem(HIT_KEY, JSON.stringify(stats))
}

export function loadSideStreaks(): SideStreaks {
  try {
    const raw = localStorage.getItem(SIDE_KEY)
    if (!raw) return { p1: 0, p2: 0 }
    return { p1: 0, p2: 0, ...JSON.parse(raw) }
  } catch {
    return { p1: 0, p2: 0 }
  }
}

export function saveSideStreaks(streaks: SideStreaks) {
  localStorage.setItem(SIDE_KEY, JSON.stringify(streaks))
}
