let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  if (!ctx) ctx = new AudioContext()
  return ctx
}

export function playTone(kind: 'ok' | 'fail' | 'clear', enabled: boolean) {
  if (!enabled) return
  const ac = audio()
  if (!ac) return
  if (ac.state === 'suspended') void ac.resume()
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = 'sine'
  osc.frequency.value = kind === 'fail' ? 180 : kind === 'clear' ? 660 : 420
  gain.gain.value = 0.04
  osc.connect(gain)
  gain.connect(ac.destination)
  const now = ac.currentTime
  gain.gain.setValueAtTime(0.04, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12)
  osc.start(now)
  osc.stop(now + 0.13)
}

export function playClick(enabled: boolean, accent = false) {
  if (!enabled) return
  const ac = audio()
  if (!ac) return
  if (ac.state === 'suspended') void ac.resume()
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = 'square'
  osc.frequency.value = accent ? 880 : 620
  gain.gain.value = 0.03
  osc.connect(gain)
  gain.connect(ac.destination)
  const now = ac.currentTime
  gain.gain.setValueAtTime(0.03, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06)
  osc.start(now)
  osc.stop(now + 0.07)
}

export function playRhythmTrack(
  enabled: boolean,
  countInBeats: number,
  beatMs: number,
  stepOffsetsMs: number[],
): () => void {
  if (!enabled) return () => undefined
  const timers: number[] = []
  for (let i = 0; i < countInBeats; i += 1) {
    timers.push(window.setTimeout(() => playClick(true, i === countInBeats - 1), i * beatMs))
  }
  const startAt = countInBeats * beatMs
  for (const offset of stepOffsetsMs) {
    timers.push(window.setTimeout(() => playClick(true, false), startAt + offset))
  }
  return () => {
    for (const id of timers) window.clearTimeout(id)
  }
}
