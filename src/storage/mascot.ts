import { publicAssetUrl } from '../data/publicUrl'

export const MASCOT_STORAGE_KEY = 'combo-lab-mascot'
export const DEFAULT_MASCOT_ENABLED = true

interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function defaultStorage(): StorageLike | null {
  try {
    return globalThis.localStorage
  } catch {
    return null
  }
}

export function loadMascotEnabled(storage: StorageLike | null = defaultStorage()): boolean {
  if (!storage) return DEFAULT_MASCOT_ENABLED
  try {
    const raw = storage.getItem(MASCOT_STORAGE_KEY)
    if (raw == null) return DEFAULT_MASCOT_ENABLED
    return raw !== '0' && raw !== 'false'
  } catch {
    return DEFAULT_MASCOT_ENABLED
  }
}

export function saveMascotEnabled(
  enabled: boolean,
  storage: StorageLike | null = defaultStorage(),
) {
  if (!storage) return
  storage.setItem(MASCOT_STORAGE_KEY, enabled ? '1' : '0')
}

export function mascotVisible({ enabled, stealth }: { enabled: boolean; stealth: boolean }): boolean {
  return enabled && !stealth
}

export function coachMascotSrc(base = import.meta.env.BASE_URL): string {
  return publicAssetUrl('mascot-coach.webp', base)
}
