import type { Leniency, LenienceWindows } from './types'

export const LENIENCY: Record<Leniency, LenienceWindows> = {
  strict: {
    cancelMax: 14,
    linkMax: 12,
    motionWindow: 14,
    buttonDirGrace: 1,
    simulWindow: 2,
    chargeBuffer: 8,
    earlyMin: 1,
  },
  standard: {
    cancelMax: 22,
    linkMax: 18,
    motionWindow: 20,
    buttonDirGrace: 2,
    simulWindow: 3,
    chargeBuffer: 10,
    earlyMin: 0,
  },
  relaxed: {
    cancelMax: 36,
    linkMax: 30,
    motionWindow: 28,
    buttonDirGrace: 3,
    simulWindow: 4,
    chargeBuffer: 12,
    earlyMin: 0,
  },
}

export const CHARGE_BUFFER_DEFAULT = 10
