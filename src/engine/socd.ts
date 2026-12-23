import type { Dir, SocdMode } from './types'

export interface RawDirs {
  left: boolean
  right: boolean
  up: boolean
  down: boolean
}

export interface SocdMemory {
  lastX: 'left' | 'right' | null
  lastY: 'up' | 'down' | null
}

export interface CleanDirs extends RawDirs {
  socdX: boolean
  socdY: boolean
}

export function cleanSocd(
  raw: RawDirs,
  mode: SocdMode,
  memory: SocdMemory,
): CleanDirs {
  let left = raw.left
  let right = raw.right
  let up = raw.up
  let down = raw.down
  const socdX = raw.left && raw.right
  const socdY = raw.up && raw.down

  if (socdX) {
    if (mode === 'neutral') {
      left = false
      right = false
    } else if (mode === 'lastWin') {
      if (memory.lastX === 'left') {
        right = false
      } else if (memory.lastX === 'right') {
        left = false
      } else {
        left = false
        right = false
      }
    } else {
      left = false
      right = false
    }
  }

  if (socdY) {
    if (mode === 'upPriority') {
      down = false
    } else if (mode === 'lastWin') {
      if (memory.lastY === 'up') {
        down = false
      } else if (memory.lastY === 'down') {
        up = false
      } else {
        up = false
        down = false
      }
    } else {
      up = false
      down = false
    }
  }

  return { left, right, up, down, socdX, socdY }
}

export function dirsToNumpad(d: RawDirs): Dir {
  const x = d.left && !d.right ? -1 : d.right && !d.left ? 1 : 0
  const y = d.down && !d.up ? -1 : d.up && !d.down ? 1 : 0
  if (x === 0 && y === 0) return 5
  if (x === 0 && y === -1) return 2
  if (x === 0 && y === 1) return 8
  if (x === -1 && y === 0) return 4
  if (x === 1 && y === 0) return 6
  if (x === -1 && y === -1) return 1
  if (x === 1 && y === -1) return 3
  if (x === -1 && y === 1) return 7
  return 9
}

export function isBack(dir: Dir): boolean {
  return dir === 1 || dir === 4 || dir === 7
}

export function isForward(dir: Dir): boolean {
  return dir === 3 || dir === 6 || dir === 9
}

export function isDown(dir: Dir): boolean {
  return dir === 1 || dir === 2 || dir === 3
}

export function isUp(dir: Dir): boolean {
  return dir === 7 || dir === 8 || dir === 9
}

export function isCrouch(dir: Dir): boolean {
  return dir === 1 || dir === 2 || dir === 3
}

export function isStand(dir: Dir): boolean {
  return dir === 4 || dir === 5 || dir === 6
}

export const DIR_ARROW: Record<Dir, string> = {
  1: '↙',
  2: '↓',
  3: '↘',
  4: '←',
  5: '·',
  6: '→',
  7: '↖',
  8: '↑',
  9: '↗',
}

export const DIR_WORD: Record<Dir, string> = {
  1: 'down-back',
  2: 'down',
  3: 'down-forward',
  4: 'back',
  5: 'neutral',
  6: 'forward',
  7: 'up-back',
  8: 'up',
  9: 'up-forward',
}
