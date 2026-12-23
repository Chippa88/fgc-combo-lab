import type { Dir, FrameSnap, HistoryEntry } from './types'

export function sameHistoryState(a: HistoryEntry, snap: FrameSnap): boolean {
  if (a.dir !== snap.dir) return false
  if (a.buttons.length !== snap.held.length) return false
  const set = new Set(a.buttons)
  return snap.held.every((b) => set.has(b))
}

export function pushHistory(
  entries: HistoryEntry[],
  snap: FrameSnap,
  nextId: number,
  max = 24,
): { entries: HistoryEntry[]; nextId: number } {
  const top = entries[0]
  if (top && sameHistoryState(top, snap)) {
    const updated = [{ ...top, frames: top.frames + 1 }, ...entries.slice(1)]
    return { entries: updated, nextId }
  }
  const entry: HistoryEntry = {
    id: nextId,
    dir: snap.dir,
    buttons: [...snap.held],
    frames: 1,
    startedAt: snap.frame,
  }
  return { entries: [entry, ...entries].slice(0, max), nextId: nextId + 1 }
}

export function dirLabel(dir: Dir): string {
  return String(dir)
}
