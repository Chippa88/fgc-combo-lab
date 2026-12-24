import { LENIENCY } from './leniency'
import type { FrameSnap, GameDef, Leniency } from './types'

export function expandButtons(game: GameDef, ids: string[]): string[] {
  const all = [...game.buttons, ...game.macros]
  const out = new Set<string>()
  for (const id of ids) {
    const def = all.find((b) => b.id === id)
    if (def?.chord?.length) {
      for (const c of def.chord) out.add(c)
    } else {
      out.add(id)
    }
  }
  return [...out]
}

export function buttonsMatch(
  game: GameDef,
  required: string[],
  snap: FrameSnap,
  history: FrameSnap[],
  leniency: Leniency,
): { ok: boolean; reason?: string } {
  if (required.length === 0) return { ok: true }

  const macros = game.macros
  for (const id of required) {
    const macro = macros.find((m) => m.id === id)
    if (macro && snap.pressed.includes(id)) {
      return { ok: true }
    }
    if (macro?.chord && macro.chord.every((c) => snap.held.includes(c))) {
      const anyOk =
        !macro.chordAny?.length ||
        macro.chordAny.some((c) => snap.held.includes(c))
      const pressedChord =
        macro.chord.some((c) => snap.pressed.includes(c)) ||
        Boolean(macro.chordAny?.some((c) => snap.pressed.includes(c)))
      if (anyOk && pressedChord) return { ok: true }
    }
    if (macro?.chordAny?.length) return { ok: false }
  }

  const needed = expandButtons(game, required)
  const w = LENIENCY[leniency]
  const window = history.filter((s) => snap.frame - s.frame <= w.simulWindow)

  const anyPressedNow = needed.some((b) => snap.pressed.includes(b))
  if (!anyPressedNow) return { ok: false }

  const missing = needed.filter((b) => {
    if (snap.held.includes(b)) return false
    return !window.some((s) => s.held.includes(b) || s.pressed.includes(b))
  })

  if (missing.length > 0) {
    if (needed.length > 1) {
      return {
        ok: false,
        reason: `Need ${needed.join('+')} together — missing ${missing.join(', ')}`,
      }
    }
    return { ok: false }
  }

  const allHeld = needed.every((b) => snap.held.includes(b))
  if (!allHeld && needed.length > 1) {
    return {
      ok: false,
      reason: `Need ${needed.join('+')} together — press them on the same beat`,
    }
  }

  return { ok: true }
}

export function anyAttackPressed(snap: FrameSnap, game: GameDef): boolean {
  const ids = new Set([
    ...game.buttons.map((b) => b.id),
    ...game.macros.map((m) => m.id),
  ])
  return snap.pressed.some((p) => ids.has(p))
}
