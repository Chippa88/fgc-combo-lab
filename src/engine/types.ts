export type Dir = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9

export type GameId =
  | 'sf6'
  | 'tekken8'
  | 'strive'
  | 'cotw'
  | '2xko'
  | 'bbcf'
  | 'mbtl'
  | 'dbfz'
  | 'umvc3'
  | 'usf4'
  | 'mk1'
  | 'tokon'

export const GAME_IDS: GameId[] = [
  'sf6',
  'tekken8',
  'strive',
  'cotw',
  '2xko',
  'bbcf',
  'mbtl',
  'dbfz',
  'umvc3',
  'usf4',
  'mk1',
  'tokon',
]

export type SocdMode = 'neutral' | 'lastWin' | 'upPriority'

export type Leniency = 'strict' | 'standard' | 'relaxed'

export type MotionId =
  | 'none'
  | 'qcf'
  | 'qcb'
  | 'dp'
  | 'rdp'
  | 'hcf'
  | 'hcb'
  | 'dd'
  | 'ff'
  | 'bb'
  | 'chargeBack'
  | 'chargeDown'
  | 'ewgf'
  | 'qcf2'
  | 'hcfK'
  | 'bf'
  | 'fb'

export type Stance = 'stand' | 'crouch' | 'any'

export type DirNeed =
  | 'none'
  | 'back'
  | 'forward'
  | 'down'
  | 'up'
  | 'df'
  | 'db'
  | 'neutral'
  | 'any'

export type ChargeDir = 'back' | 'down'

export interface ButtonDef {
  id: string
  label: string
  short: string
  color: string
  chord?: string[]
  chordAny?: string[]
}

export interface GameDef {
  id: GameId
  name: string
  shortName: string
  buttons: ButtonDef[]
  macros: ButtonDef[]
}

export interface TrialStep {
  id: string
  name: string
  notation: string
  motion: MotionId
  buttons: string[]
  anyButtons?: string[]
  stance?: Stance
  dirNeed?: DirNeed
  chargeDir?: ChargeDir
  chargeFrames?: number
  justFrame?: boolean
  holdDir?: DirNeed
  holdFrames?: number
  holdButton?: string
  windowMin?: number
  windowMax?: number
  kind?: 'input' | 'hold' | 'jump' | 'holdButton'
  air?: 'ground' | 'air' | 'any'
  launch?: boolean
  dash?: boolean
}

export type TrialDifficulty =
  | 'Beginner'
  | 'Easy'
  | 'Medium'
  | 'Hard'
  | 'BnB'
  | 'Master'
  | 'Legendary'
  | 'Godlike'

export type LegendaryTier = 'Master' | 'Legendary' | 'Godlike'

export type TrackKind = 'bnb' | 'legendary'

export type TrialTier = 'bronze' | 'silver' | 'gold' | 'master'

export interface TrialDef {
  id: string
  name: string
  difficulty: TrialDifficulty
  summary: string
  steps: TrialStep[]
  streakGoal?: number
  trackKind?: TrackKind
  gameId?: GameId
  characterId?: string
  characterName?: string
  legendaryTier?: LegendaryTier
  originNote?: string
  youtubeQuery?: string
  wikiSource?: string
  tier?: TrialTier
  role?: string
  patchVersion?: string
  sourceUrl?: string
}

export interface CharacterDef {
  id: string
  name: string
  trials: TrialDef[]
}

export interface FrameSnap {
  frame: number
  dir: Dir
  left: boolean
  right: boolean
  up: boolean
  down: boolean
  rawLeft: boolean
  rawRight: boolean
  rawUp: boolean
  rawDown: boolean
  socdX: boolean
  socdY: boolean
  held: string[]
  pressed: string[]
  released: string[]
}

export interface HistoryEntry {
  id: number
  dir: Dir
  buttons: string[]
  frames: number
  startedAt: number
}

export interface ChargeState {
  backFrames: number
  downFrames: number
  backStored: number
  downStored: number
  backBuffer: number
  downBuffer: number
}

export interface CoachEvent {
  kind: 'success' | 'fail' | 'info' | 'electric'
  text: string
  frame: number
}

export type TrialStatus = 'idle' | 'running' | 'success' | 'fail'

export interface TrialRuntime {
  status: TrialStatus
  stepIndex: number
  lastSuccessFrame: number | null
  startedAt: number | null
  coach: CoachEvent | null
  lastDrop: string | null
}

export interface LenienceWindows {
  cancelMax: number
  linkMax: number
  motionWindow: number
  buttonDirGrace: number
  simulWindow: number
  chargeBuffer: number
  earlyMin: number
}
