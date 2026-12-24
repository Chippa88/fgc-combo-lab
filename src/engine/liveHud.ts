import type { PadLive } from '../input/gamepad'
import type { TrainerSnapshot } from './trainer'

export interface LiveHudState {
  snap: TrainerSnapshot | null
  padLive: PadLive
  meterPlayhead: number | null
  sawInput: boolean
  version: number
}

type Listener = () => void

const listeners = new Set<Listener>()

let state: LiveHudState = {
  snap: null,
  padLive: { name: null, pressed: [] },
  meterPlayhead: null,
  sawInput: false,
  version: 0,
}

export function getLiveHud(): LiveHudState {
  return state
}

export function subscribeLiveHud(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function publishLiveHud(next: {
  snap: TrainerSnapshot
  padLive: PadLive
  meterPlayhead: number | null
}): void {
  const inputNow =
    next.snap.held.length > 0 ||
    next.snap.dir !== 5 ||
    next.snap.raw.buttons.length > 0 ||
    next.snap.raw.left ||
    next.snap.raw.right ||
    next.snap.raw.up ||
    next.snap.raw.down
  state = {
    snap: next.snap,
    padLive: next.padLive,
    meterPlayhead: next.meterPlayhead,
    sawInput: state.sawInput || inputNow,
    version: state.version + 1,
  }
  for (const listener of listeners) listener()
}

export function resetLiveHudInputFlag() {
  state = { ...state, sawInput: false }
}
