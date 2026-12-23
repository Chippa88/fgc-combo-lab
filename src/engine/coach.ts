import type { ChargeDir } from './types'

export function tooLate(pause: number, move: string, next: string): string {
  return `Too late (${pause}f pause after ${move} — opponent would block! Cancel right as it hits into ${next})`
}

export function tooEarly(pause: number, next: string): string {
  return `Too early (${pause}f) — wait for the previous move to connect before ${next}`
}

export function chargeShort(
  have: number,
  need: number,
  dir: ChargeDir,
): string {
  const label = dir === 'back' ? 'Back' : 'Down'
  return `Charge short (${have} / ${need}f — hold ${label} a hair longer)`
}

export function cleanCancel(frames: number): string {
  return `Clean Cancel! (${frames}f)`
}

export function cleanLink(frames: number): string {
  return `Clean Link! (${frames}f)`
}

export function electric(): string {
  return 'ELECTRIC! Just-Frame ↘+2!'
}

export function socdOverlap(a = 'A', b = 'D'): string {
  return `SOCD overlap: ${a} + ${b} cancelled to Neutral — release ${a} cleanly before ${b}`
}

export function trialClear(name: string): string {
  return `Trial clear — ${name}`
}

export function stepOk(name: string): string {
  return `${name} — good`
}
