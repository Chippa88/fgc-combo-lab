import { describe, expect, it } from 'vitest'
import { getGame } from '../data/games'
import { createFixedTimestepClock, FIXED_DT_MS } from '../engine/fixedTimestep'
import { TrainerEngine } from '../engine/trainer'
import type { TrialDef } from '../engine/types'
import {
  EdgeCapture,
  WINDOW_BOUNDARY_RULE,
  inputForWindow,
  pollHeldAt,
  windowBounds,
  type InputEdge,
} from './edgeCapture'

const TAP_EDGES: InputEdge[] = [
  { tMs: 5, seq: 1, deviceId: 'keyboard', control: 'LP', pressed: true },
  { tMs: 25, seq: 2, deviceId: 'keyboard', control: 'LP', pressed: false },
]

const trial: TrialDef = {
  id: 'tap-link',
  name: 'Tap Link',
  difficulty: 'Easy',
  summary: 'Two taps',
  steps: [
    { id: 'a', name: 'st.LP', notation: 'LP', motion: 'none', buttons: ['LP'] },
    { id: 'b', name: 'st.MP', notation: 'MP', motion: 'none', buttons: ['MP'] },
  ],
}

function repeat(count: number, deltaMs: number): number[] {
  return Array.from({ length: count }, () => deltaMs)
}

function replayInputs(edges: readonly InputEdge[], deltas: readonly number[], originMs = 0) {
  const clock = createFixedTimestepClock()
  const frames: ReturnType<typeof inputForWindow>[] = []
  for (const delta of deltas) {
    const steps = clock.advance(delta)
    const first = clock.frame - steps + 1
    for (let frame = first; frame <= clock.frame; frame += 1) {
      const { start, end } = windowBounds(originMs, frame)
      frames.push(inputForWindow(edges, start, end))
    }
  }
  return frames
}

function replayVerdicts(edges: readonly InputEdge[], deltas: readonly number[]) {
  const engine = new TrainerEngine(getGame('sf6'))
  engine.armTrial(trial)
  const inputs = replayInputs(edges, deltas)
  const verdicts: string[] = []
  inputs.forEach((input, index) => {
    engine.tick(input, index * FIXED_DT_MS)
    verdicts.push(`${engine.trial.status}:${engine.trial.stepIndex}:${engine.lastSnap?.pressed.join('+') ?? ''}`)
  })
  return { inputs, verdicts, status: engine.trial.status, stepIndex: engine.trial.stepIndex }
}

describe('B01 short-tap poll gap', () => {
  it('documents the 60 Hz window boundary rule', () => {
    expect(WINDOW_BOUNDARY_RULE).toMatch(/window end belongs to the next window/)
    expect(windowBounds(0, 1)).toEqual({ start: 0, end: FIXED_DT_MS })
  })

  it('loses a 20 ms LP tap when the host only polls after a 50 ms stall', () => {
    const normalSample = pollHeldAt(TAP_EDGES, FIXED_DT_MS)
    expect(normalSample.buttons).toEqual(['LP'])

    const stalledSamples = [50, 50 + FIXED_DT_MS, 50 + FIXED_DT_MS * 2].map((t) => pollHeldAt(TAP_EDGES, t))
    expect(stalledSamples.every((sample) => sample.buttons.length === 0)).toBe(true)
  })

  it('keeps the 20 ms tap inside the first 60 Hz window under a 50 ms stall', () => {
    const stalled = replayInputs(TAP_EDGES, [50, FIXED_DT_MS, FIXED_DT_MS])
    expect(stalled[0]?.buttons).toEqual(['LP'])
    expect(stalled[1]?.buttons).toEqual(['LP'])
    expect(stalled[2]?.buttons).toEqual([])
  })
})

describe('B02 timestamped edge replay', () => {
  const routeEdges: InputEdge[] = [
    ...TAP_EDGES,
    { tMs: 80, seq: 3, deviceId: 'keyboard', control: 'MP', pressed: true },
    { tMs: 110, seq: 4, deviceId: 'keyboard', control: 'MP', pressed: false },
  ]

  it('replays identical ordered inputs and verdicts at 60, 90, and 120 Hz', () => {
    const hz60 = replayVerdicts(routeEdges, repeat(12, 1000 / 60))
    const hz90 = replayVerdicts(routeEdges, repeat(18, 1000 / 90))
    const hz120 = replayVerdicts(routeEdges, repeat(24, 1000 / 120))
    expect(hz60.inputs).toEqual(hz90.inputs)
    expect(hz60.inputs).toEqual(hz120.inputs)
    expect(hz60.verdicts).toEqual(hz90.verdicts)
    expect(hz60.verdicts).toEqual(hz120.verdicts)
    expect(hz60.status).toBe('success')
    expect(hz90.status).toBe('success')
    expect(hz120.status).toBe('success')
  })

  it('assigns an edge that lands on the window end to the following frame', () => {
    const edges: InputEdge[] = [
      { tMs: FIXED_DT_MS, seq: 1, deviceId: 'keyboard', control: 'LP', pressed: true },
    ]
    expect(inputForWindow(edges, 0, FIXED_DT_MS).buttons).toEqual([])
    expect(inputForWindow(edges, FIXED_DT_MS, FIXED_DT_MS * 2).buttons).toEqual(['LP'])
  })

  it('preserves a press and release that both land inside one window', () => {
    const edges: InputEdge[] = [
      { tMs: 2, seq: 1, deviceId: 'keyboard', control: 'LP', pressed: true },
      { tMs: 8, seq: 2, deviceId: 'keyboard', control: 'LP', pressed: false },
    ]
    expect(inputForWindow(edges, 0, FIXED_DT_MS).buttons).toEqual(['LP'])
    expect(inputForWindow(edges, FIXED_DT_MS, FIXED_DT_MS * 2).buttons).toEqual([])
  })

  it('records live keyboard edges with sequence numbers and drains them by frame', () => {
    const capture = new EdgeCapture()
    capture.setOrigin(1000)
    capture.record(1005, 'keyboard', 'LP', true)
    capture.record(1025, 'keyboard', 'LP', false)
    expect(capture.drainFrame(1).buttons).toEqual(['LP'])
    expect(capture.drainFrame(2).buttons).toEqual(['LP'])
    expect(capture.drainFrame(3).buttons).toEqual([])
    expect(capture.edges.map((edge) => edge.seq)).toEqual([1, 2])
  })
})
