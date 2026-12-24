import type { DrillMode } from '../engine/modePreserve'

export type PrimaryTab = 'train' | 'moves' | 'custom' | 'profile'

export const PRIMARY_TABS: { id: PrimaryTab; label: string; stealth: string }[] = [
  { id: 'train', label: 'Train', stealth: 'Bench' },
  { id: 'moves', label: 'Moves / Frame Data', stealth: 'Catalog' },
  { id: 'custom', label: 'Custom Lab', stealth: 'User list' },
  { id: 'profile', label: 'Profile', stealth: 'Card' },
]

export const TRAIN_SUBMODES: {
  id: DrillMode
  testId: string
  label: string
  stealth: string
}[] = [
  { id: 'trials', testId: 'mode-trials', label: 'Trials', stealth: 'Sequence' },
  { id: 'moves', testId: 'mode-moves', label: 'Moves', stealth: 'Actions' },
  { id: 'lab', testId: 'mode-lab', label: 'Motion', stealth: 'Primitives' },
  { id: 'rehearsal', testId: 'mode-rehearsal', label: 'Rehearsal', stealth: 'Drill set' },
  { id: 'legendary', testId: 'mode-legendary', label: 'Legendary', stealth: 'Advanced' },
  { id: 'boss', testId: 'mode-boss', label: 'Boss Rush', stealth: 'Sequence run' },
]

const TRAIN_MODES: DrillMode[] = ['trials', 'moves', 'lab', 'rehearsal', 'legendary', 'boss']

export function isTrainMode(mode: DrillMode): mode is (typeof TRAIN_SUBMODES)[number]['id'] {
  return TRAIN_MODES.includes(mode)
}

export function primaryTabForMode(mode: DrillMode): PrimaryTab {
  if (mode === 'movedex') return 'moves'
  if (mode === 'custom') return 'custom'
  if (mode === 'stats' || mode === 'profile') return 'profile'
  return 'train'
}
