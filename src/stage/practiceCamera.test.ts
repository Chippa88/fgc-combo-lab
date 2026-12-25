import { expect, it } from 'vitest'
import { practiceCamera } from './practiceCamera'

it.each([[1080,360,0],[1161,392,0],[1672,704,0],[2272,709,0],[750,390,206],[390,330,0],[320,255,0]])(
  'keeps actors grounded and in frame at %ix%i with a %ipx inset',
  (width, height, inset) => {
    const { left, right, standing, meter, floor } = practiceCamera(width, height, inset)
    expect(floor - standing).toBeGreaterThanOrEqual(12)
    expect(floor + 22).toBeLessThan(height)
    expect(left - standing * .33).toBeGreaterThan(inset)
    expect(right + standing * .33).toBeLessThan(width)
    expect(right - left).toBeCloseTo(2 * meter)
    if (width >= 900) expect(standing).toBeGreaterThanOrEqual(240)
  },
)
