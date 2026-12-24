export type TrainerHotkeyAction =
  | 'retry'
  | 'nextTrial'
  | 'prevTrial'
  | 'sideSwitch'
  | 'slowMo'
  | 'playRhythm'
  | 'toggleMoveList'
  | 'toggleHistory'
  | 'quickJump'
  | 'stealth'
  | 'blurSearch'

export interface TrainerHotkeys {
  retry: string
  nextTrial: string
  prevTrial: string
  sideSwitch: string
  slowMo: string
  playRhythm: string
  toggleMoveList: string
  toggleHistory: string
  quickJump: string
  stealth: string
  stealthAlt: string
}

export const DEFAULT_TRAINER_HOTKEYS: TrainerHotkeys = {
  retry: 'F8',
  nextTrial: 'BracketRight',
  prevTrial: 'BracketLeft',
  sideSwitch: 'F9',
  slowMo: 'F10',
  playRhythm: 'F7',
  toggleMoveList: 'F6',
  toggleHistory: 'F4',
  quickJump: 'Slash',
  stealth: 'F2',
  stealthAlt: 'Backslash',
}

const KEY = 'combo-lab-trainer-hotkeys'

export function loadTrainerHotkeys(): TrainerHotkeys {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...DEFAULT_TRAINER_HOTKEYS }
    return { ...DEFAULT_TRAINER_HOTKEYS, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_TRAINER_HOTKEYS }
  }
}

export function saveTrainerHotkeys(hotkeys: TrainerHotkeys) {
  localStorage.setItem(KEY, JSON.stringify(hotkeys))
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false
  const el = target as { tagName?: string; isContentEditable?: boolean }
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable)
}

export function shouldIgnorePlayKey(target: EventTarget | null): boolean {
  return isTypingTarget(target)
}

export function shouldSuppressTab(
  event: { code: string; target: EventTarget | null },
  practiceActive: boolean,
): boolean {
  return practiceActive && event.code === 'Tab' && !isTypingTarget(event.target)
}

export function resolveTrainerHotkey(
  event: { code: string; target: EventTarget | null },
  hotkeys: TrainerHotkeys,
  opts: { capturing: boolean; practiceActive: boolean },
): TrainerHotkeyAction | null {
  if (opts.capturing) return null
  if (event.code === 'Escape' && isTypingTarget(event.target)) return 'blurSearch'
  if (isTypingTarget(event.target)) return null
  if (event.code === hotkeys.stealth || event.code === hotkeys.stealthAlt) return 'stealth'
  if (event.code === hotkeys.retry) return 'retry'
  if (event.code === hotkeys.nextTrial) return 'nextTrial'
  if (event.code === hotkeys.prevTrial) return 'prevTrial'
  if (event.code === hotkeys.sideSwitch) return 'sideSwitch'
  if (event.code === hotkeys.slowMo) return 'slowMo'
  if (event.code === hotkeys.playRhythm) return 'playRhythm'
  if (event.code === hotkeys.toggleMoveList) return 'toggleMoveList'
  if (event.code === hotkeys.toggleHistory) return 'toggleHistory'
  if (event.code === hotkeys.quickJump) return 'quickJump'
  return null
}
