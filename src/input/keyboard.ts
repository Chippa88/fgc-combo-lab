import type { KeyboardBinds } from './presets'
import type { RawInput } from '../engine/trainer'

export class KeyboardState {
  down = new Set<string>()
  binds: KeyboardBinds
  capture: ((code: string) => void) | null = null
  cancelCapture: (() => void) | null = null

  constructor(binds: KeyboardBinds) {
    this.binds = binds
  }

  attach() {
    window.addEventListener('keydown', this.onDown)
    window.addEventListener('keyup', this.onUp)
    window.addEventListener('blur', this.onBlur)
  }

  detach() {
    window.removeEventListener('keydown', this.onDown)
    window.removeEventListener('keyup', this.onUp)
    window.removeEventListener('blur', this.onBlur)
  }

  private isTypingTarget(e: KeyboardEvent): boolean {
    const target = e.target
    if (!(target instanceof HTMLElement)) return false
    const tag = target.tagName
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
  }

  private onDown = (e: KeyboardEvent) => {
    if (this.isTypingTarget(e) && !this.capture) return
    if (e.code === 'Tab' && !this.capture) {
      e.preventDefault()
      return
    }
    if (this.capture) {
      e.preventDefault()
      if (e.code === 'Escape') {
        const cancel = this.cancelCapture
        this.capture = null
        this.cancelCapture = null
        cancel?.()
        return
      }
      const capture = this.capture
      this.capture = null
      this.cancelCapture = null
      capture(e.code)
      return
    }
    if (this.isBound(e.code)) e.preventDefault()
    this.down.add(e.code)
  }

  private onUp = (e: KeyboardEvent) => {
    if (this.isTypingTarget(e) && !this.capture) return
    this.down.delete(e.code)
  }

  private onBlur = () => {
    this.down.clear()
  }

  private isBound(code: string): boolean {
    const b = this.binds
    if ([b.left, b.right, b.down, b.up, b.upAlt].includes(code)) return true
    return Object.values(b.buttons).includes(code)
  }

  sample(): RawInput {
    const b = this.binds
    const buttons: string[] = []
    for (const [id, code] of Object.entries(b.buttons)) {
      if (code && this.down.has(code)) buttons.push(id)
    }
    return {
      left: Boolean(b.left) && this.down.has(b.left),
      right: Boolean(b.right) && this.down.has(b.right),
      down: Boolean(b.down) && this.down.has(b.down),
      up:
        (Boolean(b.up) && this.down.has(b.up)) ||
        (b.upAlt !== '' && this.down.has(b.upAlt)),
      buttons,
    }
  }
}

export function prettyCode(code: string): string {
  if (!code) return '—'
  if (code.startsWith('Key')) return code.slice(3)
  if (code.startsWith('Digit')) return code.slice(5)
  if (code.startsWith('Numpad')) {
    const tail = code.slice(6)
    const short: Record<string, string> = {
      Add: '+',
      Subtract: '-',
      Multiply: '*',
      Divide: '/',
      Decimal: '.',
      Enter: 'Ent',
    }
    return `Num ${short[tail] ?? tail}`
  }
  if (code === 'Space') return 'Space'
  if (code === 'ShiftLeft') return 'L Shift'
  if (code === 'ShiftRight') return 'R Shift'
  if (code === 'Semicolon') return ';'
  return code
}
