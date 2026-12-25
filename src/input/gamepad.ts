import type { DirSlot, GamepadBinds, PadSource } from './presets'
import type { RawInput } from '../engine/trainer'
import type { EdgeCapture } from './edgeCapture'

export interface PadInfo {
  id: string
  index: number
  connected: boolean
}

export interface PadLive {
  name: string | null
  pressed: string[]
}

const AXIS_EDGE = 0.6

export class GamepadState {
  binds: GamepadBinds
  capture: ((source: PadSource) => void) | null = null
  lastButtons: boolean[] = []
  lastAxes: number[] = []
  info: PadInfo | null = null
  live: PadLive = { name: null, pressed: [] }
  edges: EdgeCapture | null = null
  now: () => number = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())
  private pressedScratch: boolean[] = []
  private axesScratch: number[] = []
  private liveSig = ''

  private fillPressed(pad: Gamepad) {
    this.pressedScratch.length = pad.buttons.length
    for (let i = 0; i < pad.buttons.length; i += 1) {
      const b = pad.buttons[i]!
      this.pressedScratch[i] = b.pressed || b.value > 0.5
    }
  }

  private fillAxes(pad: Gamepad) {
    this.axesScratch.length = pad.axes.length
    for (let i = 0; i < pad.axes.length; i += 1) this.axesScratch[i] = pad.axes[i] ?? 0
  }

  private sameLive(name: string, pressed: boolean[], axes: number[]): boolean {
    const sig = `${name}|${pressed.map((p) => (p ? 1 : 0)).join('')}|${axes.map((a) => a.toFixed(2)).join(',')}`
    if (sig === this.liveSig) return true
    this.liveSig = sig
    return false
  }

  constructor(binds: GamepadBinds) {
    this.binds = binds
  }

  poll(): RawInput | null {
    const pads = navigator.getGamepads?.() ?? []
    const pad = [...pads].find((p) => p && p.connected)
    if (!pad) {
      this.info = null
      this.live = { name: null, pressed: [] }
      this.lastButtons = []
      this.lastAxes = []
      this.liveSig = ''
      return null
    }
    this.info = { id: pad.id, index: pad.index, connected: true }

    this.fillPressed(pad)
    this.fillAxes(pad)
    const pressed = this.pressedScratch
    const axes = this.axesScratch
    if (!this.sameLive(pad.id, pressed, axes)) {
      this.live = { name: pad.id, pressed: liveLabels(pressed, axes, this.binds.deadzone) }
    }

    if (this.capture) {
      const source = firstNewSource(pressed, this.lastButtons, axes, this.lastAxes)
      if (source) {
        const capture = this.capture
        this.capture = null
        this.lastButtons = pressed
        this.lastAxes = axes
        capture(source)
        return emptyInput()
      }
    }
    this.lastButtons = pressed.slice()
    this.lastAxes = axes.slice()

    const buttons: string[] = []
    for (const [id, index] of Object.entries(this.binds.buttons)) {
      if (index >= 0 && pressed[index]) buttons.push(id)
    }

    const raw = {
      left: sourceActive(this.binds.dirs.left, pressed, axes, this.binds.deadzone),
      right: sourceActive(this.binds.dirs.right, pressed, axes, this.binds.deadzone),
      up: sourceActive(this.binds.dirs.up, pressed, axes, this.binds.deadzone),
      down: sourceActive(this.binds.dirs.down, pressed, axes, this.binds.deadzone),
      buttons,
    }
    this.edges?.recordRaw(this.now(), this.info?.id ?? 'gamepad', raw)
    return raw
  }
}

function emptyInput(): RawInput {
  return { left: false, right: false, up: false, down: false, buttons: [] }
}

function sourceActive(
  sources: PadSource[] | undefined,
  pressed: boolean[],
  axes: number[],
  deadzone: number,
): boolean {
  if (!sources?.length) return false
  return sources.some((source) => {
    if (source.kind === 'button') return Boolean(pressed[source.index])
    const value = axes[source.axis] ?? 0
    return source.dir < 0 ? value < -deadzone : value > deadzone
  })
}

function firstNewSource(
  pressed: boolean[],
  lastButtons: boolean[],
  axes: number[],
  lastAxes: number[],
): PadSource | null {
  const idx = pressed.findIndex((p, i) => p && !lastButtons[i])
  if (idx >= 0) return { kind: 'button', index: idx }
  for (let axis = 0; axis < axes.length; axis += 1) {
    const value = axes[axis] ?? 0
    const prev = lastAxes[axis] ?? 0
    if (value <= -AXIS_EDGE && prev > -AXIS_EDGE) return { kind: 'axis', axis, dir: -1 }
    if (value >= AXIS_EDGE && prev < AXIS_EDGE) return { kind: 'axis', axis, dir: 1 }
  }
  return null
}

function liveLabels(pressed: boolean[], axes: number[], deadzone: number): string[] {
  const labels: string[] = []
  pressed.forEach((on, index) => {
    if (on) labels.push(formatPadSource({ kind: 'button', index }))
  })
  axes.forEach((value, axis) => {
    if (value < -deadzone) labels.push(formatPadSource({ kind: 'axis', axis, dir: -1 }))
    if (value > deadzone) labels.push(formatPadSource({ kind: 'axis', axis, dir: 1 }))
  })
  return labels
}

export function mergeInputs(a: RawInput, b: RawInput | null): RawInput {
  if (!b) return a
  const buttons = new Set([...a.buttons, ...b.buttons])
  return {
    left: a.left || b.left,
    right: a.right || b.right,
    up: a.up || b.up,
    down: a.down || b.down,
    buttons: [...buttons],
  }
}

export function formatPadSource(source: PadSource): string {
  if (source.kind === 'axis') return `Axis ${source.axis} ${source.dir < 0 ? '-' : '+'}`
  if (source.index === 12) return 'D-Pad Up'
  if (source.index === 13) return 'D-Pad Down'
  if (source.index === 14) return 'D-Pad Left'
  if (source.index === 15) return 'D-Pad Right'
  return `GP Btn ${source.index}`
}

export function formatPadSources(sources: PadSource[] | undefined): string {
  if (!sources?.length) return '—'
  return sources.map(formatPadSource).join(' + ')
}

export function formatPadButton(index: number | undefined): string {
  if (index === undefined || index < 0) return '—'
  return formatPadSource({ kind: 'button', index })
}

export function padButtonName(index: number): string {
  return formatPadButton(index)
}

export const DIR_SLOTS: DirSlot[] = ['up', 'down', 'left', 'right']
