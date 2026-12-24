export type SfxId =
  | 'hit_light'
  | 'hit_medium'
  | 'hit_heavy'
  | 'hit_special'
  | 'hit_super'
  | 'block'
  | 'whiff'
  | 'launcher'
  | 'frame_clean'
  | 'combo_step'
  | 'trial_clear'
  | 'super_freeze'
  | 'boss_warning'
  | 'boss_tick'
  | 'ui_focus'
  | 'ui_confirm'
  | 'drop'

export type AudioMode = 'bgm_sfx' | 'sfx' | 'mute'

export interface SfxEngineState {
  mode: AudioMode
  volume: number
  stealthLocked: boolean
  priorMode: AudioMode
  bgmPlaceholder: true
}

const STORAGE_KEY = 'combo-lab-audio-v1'

let ctx: AudioContext | null = null
let master: GainNode | null = null
let limiter: DynamicsCompressorNode | null = null
let clipper: WaveShaperNode | null = null

let mode: AudioMode = 'sfx'
let volume = 0.7
let stealthLocked = false
let priorMode: AudioMode = 'sfx'

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}

function persist() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ mode: stealthLocked ? priorMode : mode, volume }),
    )
  } catch {
    // Ignore quota / private-mode failures.
  }
}

export function loadAudioPreferences(): { mode: AudioMode; volume: number } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { mode: 'sfx', volume: 0.7 }
    const parsed = JSON.parse(raw) as { mode?: AudioMode; volume?: number }
    const nextMode = parsed.mode === 'bgm_sfx' || parsed.mode === 'mute' || parsed.mode === 'sfx' ? parsed.mode : 'sfx'
    return { mode: nextMode, volume: clamp01(parsed.volume ?? 0.7) }
  } catch {
    return { mode: 'sfx', volume: 0.7 }
  }
}

function audio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  if (!ctx) ctx = new AudioContext()
  return ctx
}

function softClipCurve(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(new ArrayBuffer(256 * 4))
  for (let i = 0; i < curve.length; i += 1) {
    const x = (i / 255) * 2 - 1
    curve[i] = Math.tanh(x * 1.35)
  }
  return curve
}

function bus(ac: AudioContext): AudioNode {
  if (!limiter || limiter.context !== ac) {
    limiter = ac.createDynamicsCompressor()
    limiter.threshold.value = -16
    limiter.knee.value = 10
    limiter.ratio.value = 6
    limiter.attack.value = 0.002
    limiter.release.value = 0.1
    clipper = ac.createWaveShaper()
    clipper.curve = softClipCurve()
    clipper.oversample = '2x'
    master = ac.createGain()
    master.gain.value = outputGain()
    limiter.connect(clipper)
    clipper.connect(master)
    master.connect(ac.destination)
  }
  return limiter
}

function outputGain(): number {
  if (stealthLocked || mode === 'mute') return 0
  return volume
}

function applyGain() {
  if (master) master.gain.value = outputGain()
}

export function getSfxEngineState(): SfxEngineState {
  return { mode, volume, stealthLocked, priorMode, bgmPlaceholder: true }
}

export function sfxAudible(): boolean {
  return !stealthLocked && mode !== 'mute' && volume > 0
}

export function setAudioMode(next: AudioMode) {
  if (stealthLocked) {
    priorMode = next
    persist()
    return
  }
  mode = next
  applyGain()
  persist()
}

export function cycleAudioMode(): AudioMode {
  const order: AudioMode[] = ['bgm_sfx', 'sfx', 'mute']
  const current = stealthLocked ? priorMode : mode
  const next = order[(order.indexOf(current) + 1) % order.length] ?? 'sfx'
  setAudioMode(next)
  return stealthLocked ? priorMode : mode
}

export function toggleQuickMute(): AudioMode {
  const current = stealthLocked ? priorMode : mode
  if (current === 'mute') setAudioMode(priorMode === 'mute' ? 'sfx' : priorMode)
  else {
    priorMode = current
    setAudioMode('mute')
  }
  return stealthLocked ? priorMode : mode
}

export function setSfxVolume(value: number) {
  volume = clamp01(value)
  applyGain()
  persist()
}

export function setStealthAudioLock(locked: boolean) {
  if (locked === stealthLocked) {
    applyGain()
    return
  }
  if (locked) {
    priorMode = mode === 'mute' ? priorMode : mode
    stealthLocked = true
    mode = 'mute'
    applyGain()
    const ac = ctx
    if (ac && ac.state === 'running') void ac.suspend()
    return
  }
  stealthLocked = false
  mode = priorMode
  applyGain()
  const ac = ctx
  if (ac && ac.state === 'suspended') void ac.resume()
}

export function unlockSfxEngine() {
  const prefs = loadAudioPreferences()
  mode = prefs.mode
  volume = prefs.volume
  priorMode = prefs.mode === 'mute' ? 'sfx' : prefs.mode
  applyGain()
}

function resume(ac: AudioContext) {
  if (stealthLocked) return
  if (ac.state === 'suspended') void ac.resume()
}

function envGain(ac: AudioContext, start: number, peak: number, dur: number): GainNode {
  const gain = ac.createGain()
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), start + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  return gain
}

function noiseBuffer(ac: AudioContext, dur: number): AudioBuffer {
  const buffer = ac.createBuffer(1, Math.max(1, Math.floor(ac.sampleRate * dur)), ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1
  return buffer
}

function playNoise(
  ac: AudioContext,
  start: number,
  dur: number,
  freq: number,
  peak: number,
  q = 1.4,
  type: BiquadFilterType = 'bandpass',
) {
  const src = ac.createBufferSource()
  src.buffer = noiseBuffer(ac, dur)
  const filter = ac.createBiquadFilter()
  filter.type = type
  filter.frequency.value = freq
  filter.Q.value = q
  const gain = envGain(ac, start, peak, dur)
  src.connect(filter)
  filter.connect(gain)
  gain.connect(bus(ac))
  src.start(start)
  src.stop(start + dur + 0.02)
}

function playOsc(
  ac: AudioContext,
  start: number,
  freq: number,
  dur: number,
  peak: number,
  type: OscillatorType = 'sine',
  endFreq?: number,
) {
  const osc = ac.createOscillator()
  const gain = envGain(ac, start, peak, dur)
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + dur)
  osc.connect(gain)
  gain.connect(bus(ac))
  osc.start(start)
  osc.stop(start + dur + 0.02)
}

function recipe(ac: AudioContext, id: SfxId, now: number) {
  if (id === 'hit_light') {
    playNoise(ac, now, 0.035, 1800, 0.11, 2.5)
    playOsc(ac, now, 220, 0.04, 0.09, 'triangle', 95)
    return
  }
  if (id === 'hit_medium') {
    playNoise(ac, now, 0.065, 1100, 0.13, 1.8)
    playOsc(ac, now, 170, 0.075, 0.11, 'sine', 55)
    return
  }
  if (id === 'hit_heavy' || id === 'hit_special') {
    playNoise(ac, now, 0.11, 800, 0.14, 1.2)
    playNoise(ac, now, 0.03, 2400, 0.1, 2.2)
    playOsc(ac, now, 140, 0.13, 0.14, 'sine', 38)
    playOsc(ac, now, 320, 0.02, 0.05, 'triangle', 180)
    return
  }
  if (id === 'hit_super' || id === 'super_freeze') {
    playOsc(ac, now, 110, 0.466, 0.16, 'sine', 32)
    playOsc(ac, now, 1200, 0.18, 0.05, 'sawtooth', 2800)
    playNoise(ac, now, 0.08, 1800, 0.08, 1.1, 'highpass')
    return
  }
  if (id === 'block') {
    playNoise(ac, now, 0.045, 2600, 0.1, 6)
    playOsc(ac, now, 520, 0.04, 0.05, 'square')
    playOsc(ac, now, 780, 0.04, 0.04, 'triangle')
    return
  }
  if (id === 'whiff') {
    playNoise(ac, now, 0.08, 450, 0.05, 1.1)
    playNoise(ac, now + 0.025, 0.05, 1600, 0.04, 1.3)
    playNoise(ac, now + 0.05, 0.03, 600, 0.03, 1.2)
    return
  }
  if (id === 'launcher') {
    recipe(ac, 'hit_heavy', now)
    playOsc(ac, now, 220, 0.16, 0.07, 'sawtooth', 680)
    return
  }
  if (id === 'frame_clean') {
    playOsc(ac, now, 880, 0.18, 0.06, 'sine')
    playOsc(ac, now, 1318.5, 0.18, 0.045, 'sine')
    return
  }
  if (id === 'combo_step') {
    playOsc(ac, now, 660, 0.07, 0.045, 'triangle')
    playOsc(ac, now + 0.04, 880, 0.08, 0.04, 'triangle')
    return
  }
  if (id === 'trial_clear') {
    playOsc(ac, now, 523.25, 0.065, 0.06, 'triangle')
    playOsc(ac, now + 0.065, 659.25, 0.065, 0.06, 'triangle')
    playOsc(ac, now + 0.13, 783.99, 0.065, 0.055, 'square')
    playOsc(ac, now + 0.195, 1046.5, 0.12, 0.05, 'triangle')
    return
  }
  if (id === 'boss_warning') {
    playOsc(ac, now, 196, 0.16, 0.08, 'sawtooth', 98)
    playNoise(ac, now, 0.08, 900, 0.06, 2)
    return
  }
  if (id === 'boss_tick') {
    playOsc(ac, now, 880, 0.04, 0.04, 'square')
    return
  }
  if (id === 'ui_focus') {
    playOsc(ac, now, 740, 0.04, 0.03, 'triangle')
    return
  }
  if (id === 'ui_confirm') {
    playOsc(ac, now, 520, 0.05, 0.04, 'triangle')
    playOsc(ac, now + 0.04, 780, 0.07, 0.035, 'triangle')
    return
  }
  playOsc(ac, now, 140, 0.12, 0.07, 'sine', 75)
}

export function playSfx(id: SfxId, enabled = true): boolean {
  if (!enabled || !sfxAudible()) return false
  const ac = audio()
  if (!ac) return false
  resume(ac)
  recipe(ac, id, ac.currentTime)
  return true
}

export function playHitSfx(
  strength: 'light' | 'medium' | 'heavy' | 'special' | 'super',
  enabled = true,
): boolean {
  if (strength === 'light') return playSfx('hit_light', enabled)
  if (strength === 'heavy') return playSfx('hit_heavy', enabled)
  if (strength === 'special') return playSfx('hit_special', enabled)
  if (strength === 'super') return playSfx('hit_super', enabled)
  return playSfx('hit_medium', enabled)
}

export function audioModeLabel(next: AudioMode, stealth = false): string {
  if (stealth) {
    if (next === 'mute') return 'Mute'
    if (next === 'bgm_sfx') return 'Cues+'
    return 'Cues'
  }
  if (next === 'bgm_sfx') return 'BGM+SFX'
  if (next === 'sfx') return 'SFX'
  return 'Mute'
}

unlockSfxEngine()
