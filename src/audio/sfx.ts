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
  const ac = audio()
  if (!ac) return
  resume(ac)
  const now = ac.currentTime
  if (kind === 'fail') {
    playDrop(true)
    return
  }
  if (kind === 'clear') {
    playConnected(true)
    return
  }
  playSine(ac, now, 420, 0.08, 0.05)
}

export function playStepHit(enabled: boolean) {
  if (!enabled) return
  const ac = audio()
  if (!ac) return
  resume(ac)
  const now = ac.currentTime
  playNoiseBurst(ac, now, 0.018, 2400, 0.08)
  playSine(ac, now, 140, 0.035, 0.07)
}

export function playConnected(enabled: boolean) {
  if (!enabled) return
  const ac = audio()
  if (!ac) return
  resume(ac)
  const now = ac.currentTime
  playSine(ac, now, 523.25, 0.12, 0.06)
  playSine(ac, now + 0.09, 783.99, 0.16, 0.06)
}

export function playJustFrame(enabled: boolean) {
  if (!enabled) return
  const ac = audio()
  if (!ac) return
  resume(ac)
  const now = ac.currentTime
  playNoiseBurst(ac, now, 0.015, 4200, 0.09)
  playSine(ac, now, 659.25, 0.08, 0.05)
  playSine(ac, now + 0.06, 987.77, 0.08, 0.05)
  playSine(ac, now + 0.12, 1318.51, 0.14, 0.055)
}

export function playGuardBlock(enabled: boolean) {
  if (!enabled) return
  const ac = audio()
  if (!ac) return
  resume(ac)
  const now = ac.currentTime
  playNoiseBurst(ac, now, 0.028, 420, 0.07)
  playSine(ac, now, 90, 0.05, 0.06, 'triangle')
}

export function playWhiff(enabled: boolean) {
  if (!enabled) return
  const ac = audio()
  if (!ac) return
  resume(ac)
  const now = ac.currentTime
  playNoiseBurst(ac, now, 0.045, 1800, 0.035)
  playSine(ac, now, 620, 0.04, 0.02)
}

export function playSuperFlash(enabled: boolean) {
  if (!enabled) return
  const ac = audio()
  if (!ac) return
  resume(ac)
  const now = ac.currentTime
  playSine(ac, now, 392, 0.09, 0.05)
  playSine(ac, now + 0.05, 587.33, 0.12, 0.05)
  playSine(ac, now + 0.11, 784, 0.16, 0.045)
}

export function playDrop(enabled: boolean) {
  if (!enabled) return
  const ac = audio()
  if (!ac) return
  resume(ac)
  const now = ac.currentTime
  const osc = ac.createOscillator()
  const gain = envGain(ac, now, 0.07, 0.12)
  osc.type = 'sine'
  osc.frequency.setValueAtTime(140, now)
  osc.frequency.exponentialRampToValueAtTime(75, now + 0.1)
  osc.connect(gain)
  gain.connect(bus(ac))
  osc.start(now)
  osc.stop(now + 0.13)
}

export function playClick(enabled: boolean, accent = false) {
  if (!enabled) return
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
  if (!enabled) return () => undefined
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
