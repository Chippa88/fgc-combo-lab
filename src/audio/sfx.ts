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
