import { P1_STANDING_HEIGHT_UNIT } from './dummyMascot'
import { stageFloorY } from './ocSprites'

// Screen-space framing only. Never feed these distances into the trial clock.
export function practiceCamera(width: number, height: number, inset: number) {
  const floor = stageFloorY(height)
  const lane = Math.max(1, width - inset)
  const center = width / 2 + inset / 2
  const standing = Math.min(
    Math.max(240, height * 0.62), 340, floor - 12, lane * 0.63,
  )
  const meter = Math.min(lane * 0.225, Math.max(width / 9, standing * 0.44))
  return {
    floor, center, meter, standing,
    spriteScale: standing / P1_STANDING_HEIGHT_UNIT,
    left: center - meter,
    right: center + meter,
  }
}
