export interface DisplaySettings {
  frameMeter: boolean
  attackStrip: boolean
  inputHistory: boolean
  controller: boolean
  cancelBar: boolean
  coaching: boolean
  moveList: boolean
  audio: boolean
  inputConfig: boolean
  hitspark: boolean
  trainingStage: boolean
  notationStyle: 'arrows' | 'leverless'
  cutInMode: 'full' | 'fast' | 'stealth'
}

export const DEFAULT_DISPLAY: DisplaySettings = {
  frameMeter: true,
  attackStrip: true,
  inputHistory: true,
  controller: false,
  cancelBar: true,
  coaching: true,
  moveList: false,
  audio: true,
  inputConfig: true,
  hitspark: true,
  trainingStage: true,
  notationStyle: 'arrows',
  cutInMode: 'full',
}

const KEY = 'combo-lab-display-v3'

export function loadDisplay(): DisplaySettings {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...DEFAULT_DISPLAY }
    return { ...DEFAULT_DISPLAY, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_DISPLAY }
  }
}

export function saveDisplay(settings: DisplaySettings) {
  localStorage.setItem(KEY, JSON.stringify(settings))
}

export const DISPLAY_TOGGLES: {
  key: keyof DisplaySettings
  label: string
  stealth: string
}[] = [
  { key: 'frameMeter', label: 'Frame Meter', stealth: 'Timing bar' },
  { key: 'attackStrip', label: 'Attack & Frame Data Strip', stealth: 'Move readout' },
  { key: 'inputHistory', label: 'Input History', stealth: 'Event log' },
  { key: 'controller', label: 'Virtual Controller / Hitbox', stealth: 'Pad view' },
  { key: 'cancelBar', label: 'Cancel & Link Timing Bar', stealth: 'Window bar' },
  { key: 'coaching', label: 'Step-by-Step Coaching Hints', stealth: 'Diagnostics' },
  { key: 'moveList', label: 'Move List Panel', stealth: 'Action list' },
  { key: 'audio', label: 'Audio / Metronome', stealth: 'Cues' },
  { key: 'inputConfig', label: 'Controller & Input Config', stealth: 'Device map' },
  { key: 'hitspark', label: 'Just Frame hitspark', stealth: 'Clear flash' },
  { key: 'trainingStage', label: 'Training Dummy Stage', stealth: 'Stage view' },
]
