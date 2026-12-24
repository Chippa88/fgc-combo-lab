import { useSyncExternalStore } from 'react'
import { getLiveHud, subscribeLiveHud, type LiveHudState } from '../engine/liveHud'

export function useLiveHud(): LiveHudState {
  return useSyncExternalStore(subscribeLiveHud, getLiveHud, getLiveHud)
}
