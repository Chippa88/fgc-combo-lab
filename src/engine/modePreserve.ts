export type DrillMode =
  | 'trials'
  | 'lab'
  | 'custom'
  | 'moves'
  | 'rehearsal'
  | 'legendary'
  | 'boss'
  | 'movedex'
  | 'stats'
  | 'profile'

const KEEP: DrillMode[] = ['trials', 'lab', 'custom', 'moves', 'rehearsal', 'legendary']

export function modeAfterGameSwitch(mode: DrillMode): DrillMode {
  if (mode === 'boss') return 'boss'
  if (KEEP.includes(mode)) return mode
  return 'trials'
}

export function modeAfterCharacterSwitch(mode: DrillMode): DrillMode {
  if (KEEP.includes(mode)) return mode
  return 'trials'
}
