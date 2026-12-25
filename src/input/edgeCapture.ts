import { FIXED_DT_MS } from '../engine/fixedTimestep'
import type { RawInput } from '../engine/trainer'

export const DIR_CONTROLS = ['left', 'right', 'up', 'down'] as const
export type DirControl = (typeof DIR_CONTROLS)[number]

/**
 * Window n (1-based simulation frame) covers
 * [origin + (n-1)*dt, origin + n*dt).
 * An edge whose timestamp equals the window end belongs to the next window.
 */
export const WINDOW_BOUNDARY_RULE =
  'Window n covers [origin + (n-1)*dt, origin + n*dt). An edge at the window end belongs to the next window.'

export interface InputEdge {
  tMs: number
  seq: number
  deviceId: string
  control: string
  pressed: boolean
}

export function emptyRawInput(): RawInput {
  return { left: false, right: false, up: false, down: false, buttons: [] }
}

export function cloneRawInput(input: RawInput): RawInput {
  return {
    left: input.left,
    right: input.right,
    up: input.up,
    down: input.down,
    buttons: [...input.buttons],
  }
}

function isDir(control: string): control is DirControl {
  return control === 'left' || control === 'right' || control === 'up' || control === 'down'
}

export function controlActive(state: RawInput, control: string): boolean {
  if (isDir(control)) return state[control]
  return state.buttons.includes(control)
}

export function applyControl(state: RawInput, control: string, pressed: boolean): void {
  if (isDir(control)) {
    state[control] = pressed
    return
  }
  const next = new Set(state.buttons)
  if (pressed) next.add(control)
  else next.delete(control)
  state.buttons = [...next].sort()
}

export function sortEdges(edges: readonly InputEdge[]): InputEdge[] {
  return [...edges].sort((a, b) => a.tMs - b.tMs || a.seq - b.seq)
}

export function heldAt(edges: readonly InputEdge[], tMs: number, inclusiveEnd: boolean): RawInput {
  const state = emptyRawInput()
  for (const edge of sortEdges(edges)) {
    if (inclusiveEnd ? edge.tMs > tMs : edge.tMs >= tMs) break
    applyControl(state, edge.control, edge.pressed)
  }
  return state
}

/** Reconstruct the trainer sample for one 60 Hz window from timestamped edges. */
function mergeRaw(a: RawInput, b: RawInput): RawInput {
  return {
    left: a.left || b.left,
    right: a.right || b.right,
    up: a.up || b.up,
    down: a.down || b.down,
    buttons: [...new Set([...a.buttons, ...b.buttons])].sort(),
  }
}

function inputForDeviceWindow(edges: readonly InputEdge[], startMs: number, endMs: number): RawInput {
  const startHeld = heldAt(edges, startMs, false)
  const endHeld = cloneRawInput(startHeld)
  const seen = emptyRawInput()
  for (const edge of sortEdges(edges)) {
    if (edge.tMs < startMs) continue
    if (edge.tMs >= endMs) break
    applyControl(endHeld, edge.control, edge.pressed)
    if (edge.pressed) applyControl(seen, edge.control, true)
  }
  const out = emptyRawInput()
  for (const dir of DIR_CONTROLS) {
    out[dir] = startHeld[dir] || seen[dir] || endHeld[dir]
  }
  out.buttons = [...new Set([...startHeld.buttons, ...seen.buttons, ...endHeld.buttons])].sort()
  return out
}

export function inputForWindow(edges: readonly InputEdge[], startMs: number, endMs: number): RawInput {
  const byDevice = new Map<string, InputEdge[]>()
  for (const edge of edges) {
    const list = byDevice.get(edge.deviceId) ?? []
    list.push(edge)
    byDevice.set(edge.deviceId, list)
  }
  let merged = emptyRawInput()
  if (byDevice.size === 0) return merged
  for (const deviceEdges of byDevice.values()) {
    merged = mergeRaw(merged, inputForDeviceWindow(deviceEdges, startMs, endMs))
  }
  return merged
}

export function windowBounds(originMs: number, frame: number): { start: number; end: number } {
  return {
    start: originMs + (frame - 1) * FIXED_DT_MS,
    end: originMs + frame * FIXED_DT_MS,
  }
}

export class EdgeCapture {
  readonly edges: InputEdge[] = []
  seq = 0
  originMs: number | null = null
  held: RawInput = emptyRawInput()
  private deviceHeld = new Map<string, RawInput>()

  setOrigin(originMs: number): void {
    this.originMs = originMs
  }

  record(tMs: number, deviceId: string, control: string, pressed: boolean): void {
    const deviceState = this.deviceHeld.get(deviceId) ?? emptyRawInput()
    if (controlActive(deviceState, control) === pressed) return
    this.seq += 1
    this.edges.push({ tMs, seq: this.seq, deviceId, control, pressed })
    applyControl(deviceState, control, pressed)
    this.deviceHeld.set(deviceId, deviceState)
    this.held = emptyRawInput()
    for (const state of this.deviceHeld.values()) this.held = mergeRaw(this.held, state)
  }

  recordRaw(tMs: number, deviceId: string, next: RawInput): void {
    for (const dir of DIR_CONTROLS) this.record(tMs, deviceId, dir, next[dir])
    const prev = new Set(this.held.buttons)
    const now = new Set(next.buttons)
    for (const btn of now) if (!prev.has(btn)) this.record(tMs, deviceId, btn, true)
    for (const btn of prev) if (!now.has(btn)) this.record(tMs, deviceId, btn, false)
  }

  drainFrame(frame: number): RawInput {
    const origin = this.originMs ?? 0
    const { start, end } = windowBounds(origin, frame)
    return inputForWindow(this.edges, start, end)
  }

  snapshot(): RawInput {
    return cloneRawInput(this.held)
  }
}

export function pollHeldAt(edges: readonly InputEdge[], sampleMs: number): RawInput {
  return heldAt(edges, sampleMs, true)
}
