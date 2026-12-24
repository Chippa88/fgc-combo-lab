export type PracticeSpeed = 50 | 75 | 100

export const PRACTICE_SPEEDS: PracticeSpeed[] = [50, 75, 100]

export function scaleWindow(frames: number, speed: PracticeSpeed): number {
  if (speed === 100) return frames
  return Math.round(frames * (100 / speed))
}

export function scaleChargeFrames(frames: number, speed: PracticeSpeed): number {
  return scaleWindow(frames, speed)
}

export function canAwardJustFrame(speed: PracticeSpeed): boolean {
  return speed === 100
}

export function canSubmitBossRush(speed: PracticeSpeed): boolean {
  return speed === 100
}

export function practiceSpeedBadge(speed: PracticeSpeed): string | null {
  if (speed === 100) return null
  return `Practice Speed (${speed}%)`
}

export function applyPracticeGrade<T extends { grade: string; stars: number; label: string; diagnostic: string }>(
  grade: T | null,
  speed: PracticeSpeed,
): T | null {
  if (!grade) return null
  if (canAwardJustFrame(speed) || grade.grade !== 'perfect') return grade
  return {
    ...grade,
    grade: 'clear',
    stars: 1,
    label: '★ CONNECTED',
    diagnostic: `★ CONNECTED · ${practiceSpeedBadge(speed)}`,
  }
}
