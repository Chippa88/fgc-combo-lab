export const HISTORY_VISIBLE_CAP = 12

export function visibleHistory<T>(entries: T[], cap = HISTORY_VISIBLE_CAP): T[] {
  return entries.slice(0, Math.max(0, cap))
}
