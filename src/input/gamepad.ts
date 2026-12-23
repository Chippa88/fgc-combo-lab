import type { GamepadBinds } from './presets'
import type { RawInput } from '../engine/trainer'

export interface PadInfo {
  id: string
  index: number
  connected: boolean
}

export class GamepadState {
  binds: GamepadBinds
  capture: ((button: number) => void) | null = null
  lastButtons: boolean[] = []
  info: PadInfo | null = null

  constructor(binds: GamepadBinds) {
    this.binds = binds
  }

  poll(): RawInput | null {
    const pads = navigator.getGamepads?.() ?? []
    const pad = [...pads].find((p) => p && p.connected)
    if (!pad) {
      this.info = null
      return null
    }
    this.info = { id: pad.id, index: pad.index, connected: true }

    const pressed = pad.buttons.map((b) => b.pressed || b.value > 0.5)
    if (this.capture) {
      const idx = pressed.findIndex((p, i) => p && !this.lastButtons[i])
      if (idx >= 0) {
        this.capture(idx)
        this.capture = null
      }
    }
    this.lastButtons = pressed

    const dz = this.binds.deadzone
    const ax = pad.axes[0] ?? 0
    const ay = pad.axes[1] ?? 0
    const dpadLeft = Boolean(pad.buttons[14]?.pressed)
    const dpadRight = Boolean(pad.buttons[15]?.pressed)
    const dpadUp = Boolean(pad.buttons[12]?.pressed)
    const dpadDown = Boolean(pad.buttons[13]?.pressed)

    const buttons: string[] = []
    for (const [id, index] of Object.entries(this.binds.buttons)) {
      if (pressed[index]) buttons.push(id)
    }

    return {
      left: dpadLeft || ax < -dz,
      right: dpadRight || ax > dz,
      up: dpadUp || ay < -dz,
      down: dpadDown || ay > dz,
      buttons,
    }
  }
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

export function padButtonName(index: number): string {
  const names = [
    'A / Cross',
    'B / Circle',
    'X / Square',
    'Y / Triangle',
    'LB / L1',
    'RB / R1',
    'LT / L2',
    'RT / R2',
    'Select',
    'Start',
    'L3',
    'R3',
    'D-Up',
    'D-Down',
    'D-Left',
    'D-Right',
    'Home',
  ]
  return names[index] ?? `Btn ${index}`
}
