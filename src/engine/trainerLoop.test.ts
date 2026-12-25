import { describe, expect, it } from 'vitest'
import { getGame } from '../data/games'
import { TrainerEngine } from './trainer'
import type { TrialDef } from './types'

const trial: TrialDef = {
  id: 't1',
  name: 'Link',
  difficulty: 'Easy',
  summary: 'Two hits',
  steps: [
    { id: 'a', name: 'st.LP', notation: 'LP', motion: 'none', buttons: ['LP'] },
    { id: 'b', name: 'st.MP', notation: 'MP', motion: 'none', buttons: ['MP'] },
  ],
}

describe('training loop polish', () => {
  it('keeps the last timing delta visible after a drop until the next attempt completes', () => {
    const engine = new TrainerEngine(getGame('sf6'))
    engine.armTrial(trial)
    engine.tick({ left: false, right: false, up: false, down: false, buttons: ['LP'] }, 0)
    engine.tick({ left: false, right: false, up: false, down: false, buttons: [] }, 16)
    for (let i = 0; i < 40; i += 1) {
      engine.tick({ left: false, right: false, up: false, down: false, buttons: [] }, 32 + i * 16)
    }
    expect(engine.trial.status).toBe('fail')
    const dropped = engine.lastTimingDelta
    expect(dropped).not.toBeNull()
    engine.armTrial(trial)
    expect(engine.lastTimingDelta).toEqual(dropped)
    engine.tick({ left: false, right: false, up: false, down: false, buttons: ['LP'] }, 800)
    engine.tick({ left: false, right: false, up: false, down: false, buttons: [] }, 816)
    engine.tick({ left: false, right: false, up: false, down: false, buttons: ['MP'] }, 832)
    expect(engine.trial.status).toBe('success')
    expect(engine.lastTimingDelta).toBeNull()
  })
})

it('records physical directions across a side switch while grading relative to facing', () => {
  const engine = new TrainerEngine(getGame('sf6'))
  const keys = { left: true, right: false, up: false, down: false, buttons: ['LP'] }
  engine.side = 'p2'
  engine.armTrial({ ...trial, steps: [{ ...trial.steps[0], dirNeed: 'forward' }] })
  engine.tick(keys, 0)
  expect(engine.trial.status).toBe('success')
  expect(engine.history[0].dir).toBe(4)
  engine.side = 'p1'
  engine.tick({ ...keys, left: false, right: true }, 16)
  expect(engine.history.map(entry => entry.dir)).toEqual([6, 4])
})
