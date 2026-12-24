import { playHitSfx, playSfx, setSfxVolume, sfxAudible } from './sfxEngine'

let ctx: AudioContext | null = null
let master: GainNode | null = null
let compressor: DynamicsCompressorNode | null = null
let masterVolume = 0.7

export interface RhythmEvent {
  offsetSec: number
  accent: boolean
  kind: 'click'
}

function audio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  if (!ctx) ctx = new AudioContext()
  return ctx
}

function bus(ac: AudioContext): AudioNode {
  if (!compressor || compressor.context !== ac) {
    compressor = ac.createDynamicsCompressor()
    compressor.threshold.value = -18
    compressor.knee.value = 12
    compressor.ratio.value = 4
    compressor.attack.value = 0.003
    compressor.release.value = 0.12
    master = ac.createGain()
    master.gain.value = masterVolume
    compressor.connect(master)
    master.connect(ac.destination)
  }
  return compressor
}

export function setMasterVolume(value: number) {
  masterVolume = Math.max(0, Math.min(1, value))
  setSfxVolume(masterVolume)
  if (master) master.gain.value = masterVolume
}

function resume(ac: AudioContext) {
  if (ac.state === 'suspended') void ac.resume()
}

function envGain(ac: AudioContext, start: number, peak: number, dur: number): GainNode {
  const gain = ac.createGain()
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  return gain
}

function playNoiseBurst(ac: AudioContext, start: number, dur: number, freq: number, peak: number) {
  const buffer = ac.createBuffer(1, Math.max(1, Math.floor(ac.sampleRate * dur)), ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1
  const src = ac.createBufferSource()
  src.buffer = buffer
  const filter = ac.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = freq
  filter.Q.value = 1.4
  const gain = envGain(ac, start, peak, dur)
  src.connect(filter)
  filter.connect(gain)
  gain.connect(bus(ac))
  src.start(start)
  src.stop(start + dur + 0.01)
}

function playSine(
  ac: AudioContext,
  start: number,
  freq: number,
  dur: number,
  peak: number,
  type: OscillatorType = 'sine',
) {
  const osc = ac.createOscillator()
  const gain = envGain(ac, start, peak, dur)
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  osc.connect(gain)
  gain.connect(bus(ac))
  osc.start(start)
  osc.stop(start + dur + 0.01)
}

export function playTone(kind: 'ok' | 'fail' | 'clear', enabled: boolean) {
  if (!enabled) return
  if (kind === 'fail') {
    playDrop(true)
    return
  }
  if (kind === 'clear') {
    playConnected(true)
    return
  }
  playSfx('ui_confirm', true)
}

export function playStepHit(enabled: boolean) {
  playHitSfx('medium', enabled)
}

export function playConnected(enabled: boolean) {
  playSfx('combo_step', enabled)
}

export function playJustFrame(enabled: boolean) {
  playSfx('hit_medium', enabled)
  playSfx('frame_clean', enabled)
}

export function playGuardBlock(enabled: boolean) {
  playSfx('block', enabled)
}

export function playWhiff(enabled: boolean) {
  playSfx('whiff', enabled)
}

export function playSuperFlash(enabled: boolean) {
  playSfx('super_freeze', enabled)
}

export function playDrop(enabled: boolean) {
  playSfx('drop', enabled)
}

export function playTrialClear(enabled: boolean) {
  playSfx('trial_clear', enabled)
}

export function playClick(enabled: boolean, accent = false) {
  if (!enabled || !sfxAudible()) return
  const ac = audio()
  if (!ac) return
  resume(ac)
  scheduleClick(ac, ac.currentTime, accent)
}

function scheduleClick(ac: AudioContext, start: number, accent: boolean) {
  playNoiseBurst(ac, start, 0.015, accent ? 1800 : 1400, accent ? 0.07 : 0.05)
  playSine(ac, start, accent ? 1200 : 800, 0.04, accent ? 0.05 : 0.035)
}

export function rhythmSchedule(
  countInBeats: number,
  beatMs: number,
  stepOffsetsMs: number[],
): RhythmEvent[] {
  const events: RhythmEvent[] = []
  for (let i = 0; i < countInBeats; i += 1) {
    events.push({
      offsetSec: (i * beatMs) / 1000,
      accent: i === countInBeats - 1,
      kind: 'click',
    })
  }
  const startAt = (countInBeats * beatMs) / 1000
  for (const offset of stepOffsetsMs) {
    events.push({
      offsetSec: startAt + offset / 1000,
      accent: false,
      kind: 'click',
    })
  }
  return events
}

export function playRhythmTrack(
  enabled: boolean,
  countInBeats: number,
  beatMs: number,
  stepOffsetsMs: number[],
  onEnded?: () => void,
): () => void {
  if (!enabled || !sfxAudible()) return () => undefined
  const ac = audio()
  if (!ac) {
    onEnded?.()
    return () => undefined
  }
  resume(ac)
  const events = rhythmSchedule(countInBeats, beatMs, stepOffsetsMs)
  const origin = ac.currentTime + 0.03
  for (const event of events) {
    scheduleClick(ac, origin + event.offsetSec, event.accent)
  }
  const last = events.at(-1)?.offsetSec ?? 0
  const waitMs = Math.ceil((0.03 + last + 0.08) * 1000)
  const timer = window.setTimeout(() => onEnded?.(), waitMs)
  return () => {
    window.clearTimeout(timer)
  }
}
