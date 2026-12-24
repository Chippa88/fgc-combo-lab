import { describe, expect, it } from 'vitest'
import { rhythmSchedule } from './sfx'

describe('hardware-clock rhythm scheduling', () => {
  it('places count-in and step cues on the audio clock instead of wall-clock timeouts', () => {
    const events = rhythmSchedule(3, 333, [0, 180, 360])
    expect(events).toHaveLength(6)
    expect(events[0]).toMatchObject({ offsetSec: 0, accent: false })
    expect(events[2]).toMatchObject({ offsetSec: 0.666, accent: true })
    expect(events[3]?.offsetSec).toBeCloseTo(0.999, 3)
    expect(events[5]?.offsetSec).toBeCloseTo(1.359, 3)
    expect(events.every((event) => event.kind === 'click')).toBe(true)
  })
})
