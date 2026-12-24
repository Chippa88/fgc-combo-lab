import type { PoseId } from '../data/movePose'

export const FIGHTER_JOINT_IDS = [
  'hip',
  'chest',
  'head',
  'lShoulder',
  'lElbow',
  'lHand',
  'rShoulder',
  'rElbow',
  'rHand',
  'lKnee',
  'lFoot',
  'rKnee',
  'rFoot',
] as const

export type FighterJointId = (typeof FIGHTER_JOINT_IDS)[number]

export interface Joint {
  x: number
  y: number
}

export type FighterPose = Record<FighterJointId, Joint>

export type AttackPhaseName = 'idle' | 'startup' | 'active' | 'recovery'

export interface AttackPhase {
  phase: AttackPhaseName
  t: number
}

export interface PoseSample {
  phase: AttackPhaseName
  t: number
  bob: number
}

function j(x: number, y: number): Joint {
  return { x, y }
}

function clonePose(pose: FighterPose): FighterPose {
  const next = {} as FighterPose
  for (const id of FIGHTER_JOINT_IDS) next[id] = { ...pose[id] }
  return next
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function lerpPose(a: FighterPose, b: FighterPose, t: number): FighterPose {
  const next = {} as FighterPose
  const u = Math.max(0, Math.min(1, t))
  for (const id of FIGHTER_JOINT_IDS) {
    next[id] = { x: lerp(a[id].x, b[id].x, u), y: lerp(a[id].y, b[id].y, u) }
  }
  return next
}

const IDLE: FighterPose = {
  hip: j(0, -32),
  chest: j(3, -54),
  head: j(6, -72),
  lShoulder: j(-6, -54),
  lElbow: j(-14, -40),
  lHand: j(-4, -30),
  rShoulder: j(12, -54),
  rElbow: j(18, -40),
  rHand: j(10, -28),
  lKnee: j(-11, -16),
  lFoot: j(-16, 0),
  rKnee: j(12, -16),
  rFoot: j(18, 0),
}

function poseOf(partial: Partial<FighterPose>): FighterPose {
  return { ...clonePose(IDLE), ...partial }
}

const POSES: Record<PoseId, { windup: FighterPose; strike: FighterPose }> = {
  idle: { windup: IDLE, strike: IDLE },
  crouch_idle: {
    windup: poseOf({
      hip: j(0, -20),
      chest: j(4, -36),
      head: j(7, -50),
      lKnee: j(-10, -10),
      rKnee: j(10, -10),
      lHand: j(-2, -22),
      rHand: j(12, -22),
    }),
    strike: poseOf({
      hip: j(0, -20),
      chest: j(4, -36),
      head: j(7, -50),
      lKnee: j(-10, -10),
      rKnee: j(10, -10),
    }),
  },
  stand_light: {
    windup: poseOf({
      chest: j(1, -50),
      rShoulder: j(8, -50),
      rElbow: j(4, -42),
      rHand: j(2, -36),
    }),
    strike: poseOf({
      chest: j(6, -50),
      head: j(9, -66),
      rShoulder: j(14, -50),
      rElbow: j(32, -52),
      rHand: j(50, -50),
      lHand: j(-4, -32),
    }),
  },
  stand_medium: {
    windup: poseOf({
      chest: j(0, -50),
      rShoulder: j(6, -50),
      rElbow: j(0, -40),
      rHand: j(-4, -34),
      hip: j(-2, -30),
    }),
    strike: poseOf({
      chest: j(8, -53),
      head: j(11, -71),
      hip: j(2, -32),
      rShoulder: j(16, -53),
      rElbow: j(36, -50),
      rHand: j(56, -48),
    }),
  },
  stand_heavy: {
    windup: poseOf({
      chest: j(-2, -50),
      hip: j(-4, -30),
      rShoulder: j(4, -52),
      rElbow: j(-6, -44),
      rHand: j(-10, -36),
    }),
    strike: poseOf({
      chest: j(10, -48),
      head: j(13, -64),
      hip: j(4, -29),
      rShoulder: j(18, -48),
      rElbow: j(38, -46),
      rHand: j(60, -42),
      rKnee: j(12, -16),
      rFoot: j(18, 0),
    }),
  },
  crouch_light: {
    windup: poseOf({
      hip: j(0, -20),
      chest: j(3, -36),
      head: j(6, -50),
      rElbow: j(6, -30),
      rHand: j(4, -24),
      lKnee: j(-10, -10),
      rKnee: j(10, -10),
    }),
    strike: poseOf({
      hip: j(1, -20),
      chest: j(6, -36),
      head: j(9, -50),
      rShoulder: j(12, -36),
      rElbow: j(26, -34),
      rHand: j(40, -32),
      lKnee: j(-10, -10),
      rKnee: j(10, -10),
    }),
  },
  crouch_heavy: {
    windup: poseOf({
      hip: j(-1, -20),
      chest: j(2, -36),
      head: j(5, -50),
      rElbow: j(2, -28),
      rHand: j(-2, -22),
      lKnee: j(-10, -10),
      rKnee: j(10, -10),
    }),
    strike: poseOf({
      hip: j(2, -20),
      chest: j(8, -35),
      head: j(11, -49),
      rShoulder: j(14, -35),
      rElbow: j(30, -32),
      rHand: j(46, -30),
      lKnee: j(-10, -10),
      rKnee: j(11, -10),
    }),
  },
  crouch_low_sweep: {
    windup: poseOf({
      hip: j(-2, -18),
      chest: j(2, -34),
      head: j(4, -48),
      rKnee: j(8, -12),
      rFoot: j(10, 0),
      lKnee: j(-12, -8),
    }),
    strike: poseOf({
      hip: j(2, -16),
      chest: j(8, -30),
      head: j(10, -44),
      rKnee: j(28, -10),
      rFoot: j(54, -6),
      lKnee: j(-14, -8),
      lFoot: j(-16, 0),
    }),
  },
  jump_air: {
    windup: poseOf({
      hip: j(0, -42),
      chest: j(3, -62),
      head: j(6, -78),
      lKnee: j(-10, -30),
      lFoot: j(-8, -18),
      rKnee: j(10, -32),
      rFoot: j(14, -20),
    }),
    strike: poseOf({
      hip: j(2, -44),
      chest: j(6, -64),
      head: j(9, -80),
      rElbow: j(24, -58),
      rHand: j(38, -54),
      lKnee: j(-10, -32),
      lFoot: j(-8, -20),
      rKnee: j(12, -34),
      rFoot: j(16, -22),
    }),
  },
  overhead: {
    windup: poseOf({
      rShoulder: j(8, -54),
      rElbow: j(10, -68),
      rHand: j(6, -78),
    }),
    strike: poseOf({
      chest: j(6, -48),
      rShoulder: j(14, -50),
      rElbow: j(28, -42),
      rHand: j(40, -28),
    }),
  },
  fireball_proj: {
    windup: poseOf({
      rElbow: j(8, -42),
      rHand: j(4, -40),
      lElbow: j(-4, -42),
      lHand: j(2, -38),
    }),
    strike: poseOf({
      chest: j(6, -50),
      rShoulder: j(14, -48),
      rElbow: j(26, -46),
      rHand: j(38, -44),
      lShoulder: j(0, -48),
      lElbow: j(16, -42),
      lHand: j(30, -40),
    }),
  },
  dp_rising_aa: {
    windup: poseOf({
      hip: j(0, -28),
      rElbow: j(8, -40),
      rHand: j(6, -32),
    }),
    strike: poseOf({
      hip: j(2, -46),
      chest: j(4, -66),
      head: j(6, -82),
      rShoulder: j(10, -68),
      rElbow: j(12, -84),
      rHand: j(10, -98),
      lKnee: j(-6, -32),
      lFoot: j(-8, -18),
      rKnee: j(8, -34),
      rFoot: j(10, -20),
    }),
  },
  command_grab_throw: {
    windup: poseOf({
      rHand: j(8, -36),
      lHand: j(0, -34),
    }),
    strike: poseOf({
      chest: j(8, -48),
      rElbow: j(24, -42),
      rHand: j(38, -40),
      lElbow: j(18, -38),
      lHand: j(34, -34),
    }),
  },
  rush_dash_special: {
    windup: poseOf({
      chest: j(6, -48),
      hip: j(2, -28),
      rHand: j(8, -30),
    }),
    strike: poseOf({
      chest: j(12, -46),
      head: j(16, -62),
      hip: j(6, -28),
      rShoulder: j(18, -46),
      rElbow: j(32, -42),
      rHand: j(46, -40),
      rFoot: j(18, 0),
    }),
  },
  super_flash: {
    windup: poseOf({
      chest: j(-2, -50),
      rElbow: j(-4, -42),
      rHand: j(-8, -34),
      lElbow: j(-12, -40),
      lHand: j(-8, -32),
    }),
    strike: poseOf({
      chest: j(8, -50),
      rShoulder: j(16, -50),
      rElbow: j(32, -48),
      rHand: j(48, -46),
      lElbow: j(20, -40),
      lHand: j(36, -36),
    }),
  },
  hitstun: {
    windup: poseOf({
      chest: j(-4, -48),
      head: j(-6, -62),
      rHand: j(4, -34),
      lHand: j(-12, -36),
    }),
    strike: poseOf({
      hip: j(-6, -28),
      chest: j(-10, -46),
      head: j(-14, -60),
      rShoulder: j(-2, -46),
      rElbow: j(-8, -36),
      rHand: j(-16, -32),
      lHand: j(-20, -34),
    }),
  },
  blockstun: {
    windup: poseOf({
      rElbow: j(10, -46),
      rHand: j(8, -54),
      lElbow: j(4, -42),
      lHand: j(10, -48),
    }),
    strike: poseOf({
      chest: j(0, -50),
      rShoulder: j(8, -50),
      rElbow: j(12, -44),
      rHand: j(10, -56),
      lShoulder: j(-2, -50),
      lElbow: j(8, -40),
      lHand: j(12, -50),
    }),
  },
  knockdown: {
    windup: poseOf({
      hip: j(0, -8),
      chest: j(10, -10),
      head: j(22, -12),
      lKnee: j(-16, -4),
      lFoot: j(-28, 0),
      rKnee: j(18, -4),
      rFoot: j(30, 0),
      rHand: j(16, -6),
      lHand: j(-8, -6),
    }),
    strike: poseOf({
      hip: j(0, -8),
      chest: j(10, -10),
      head: j(22, -12),
      lKnee: j(-16, -4),
      lFoot: j(-28, 0),
      rKnee: j(18, -4),
      rFoot: j(30, 0),
    }),
  },
}

export function attackPhase(
  playhead: number | null,
  startupListed: number | null,
  active: number | null,
  recovery: number | null,
): AttackPhase {
  if (playhead === null || startupListed === null) return { phase: 'idle', t: 0 }
  const startupCells = Math.max(0, startupListed - 1)
  const activeCells = Math.max(1, active ?? 1)
  const recoveryCells = Math.max(1, recovery ?? 8)
  if (playhead < startupCells) {
    const span = Math.max(1, startupCells - 1)
    return { phase: 'startup', t: startupCells <= 1 ? 1 : playhead / span }
  }
  const activeStart = startupCells
  if (playhead < activeStart + activeCells) {
    const span = Math.max(1, activeCells - 1)
    return { phase: 'active', t: activeCells <= 1 ? 1 : (playhead - activeStart) / span }
  }
  const recoveryStart = activeStart + activeCells
  if (playhead < recoveryStart + recoveryCells) {
    const span = Math.max(1, recoveryCells - 1)
    return { phase: 'recovery', t: (playhead - recoveryStart) / span }
  }
  return { phase: 'idle', t: 0 }
}

export function sampleFighterPose(pose: PoseId, sample: PoseSample): FighterPose {
  const table = POSES[pose] ?? POSES.idle
  const rest =
    pose === 'crouch_idle' || pose.startsWith('crouch')
      ? POSES.crouch_idle.windup
      : pose === 'jump_air' || pose === 'dp_rising_aa'
        ? POSES.jump_air.windup
        : pose === 'knockdown'
          ? POSES.knockdown.strike
          : IDLE
  let next: FighterPose
  if (sample.phase === 'idle' || pose === 'idle' || pose === 'crouch_idle') {
    next = clonePose(rest)
  } else if (sample.phase === 'startup') {
    next = lerpPose(rest, table.windup, 0.35 + sample.t * 0.65)
  } else if (sample.phase === 'active') {
    next = lerpPose(table.windup, table.strike, 0.55 + sample.t * 0.45)
  } else {
    next = lerpPose(table.strike, rest, sample.t)
  }
  if (sample.bob) {
    const lift = sample.bob * 1.6
    for (const id of FIGHTER_JOINT_IDS) next[id] = { ...next[id], y: next[id].y - lift }
  }
  return next
}

export function strikingReach(pose: FighterPose): number {
  return Math.hypot(pose.rHand.x - pose.chest.x, pose.rHand.y - pose.chest.y)
}

export function strikingLimb(poseId: PoseId): 'hand' | 'foot' {
  return poseId === 'crouch_low_sweep' || poseId === 'crouch_heavy' ? 'foot' : 'hand'
}

export interface VerletNode {
  x: number
  y: number
  px: number
  py: number
}

export function createScarf(count = 5): VerletNode[] {
  return Array.from({ length: count }, (_, i) => ({
    x: -6 - i * 5,
    y: -62 + i * 1.2,
    px: -6 - i * 5,
    py: -62 + i * 1.2,
  }))
}

export function stepScarf(
  nodes: VerletNode[],
  anchorX: number,
  anchorY: number,
  windX: number,
  frozen: boolean,
): void {
  if (nodes.length === 0) return
  nodes[0].x = anchorX
  nodes[0].y = anchorY
  nodes[0].px = anchorX
  nodes[0].py = anchorY
  if (frozen) return
  for (let i = 1; i < nodes.length; i += 1) {
    const n = nodes[i]
    const vx = (n.x - n.px) * 0.86
    const vy = (n.y - n.py) * 0.86
    n.px = n.x
    n.py = n.y
    n.x += vx + windX
    n.y += vy + 0.18
  }
  for (let k = 0; k < 3; k += 1) {
    for (let i = 1; i < nodes.length; i += 1) {
      const a = nodes[i - 1]
      const b = nodes[i]
      const dx = b.x - a.x
      const dy = b.y - a.y
      const dist = Math.hypot(dx, dy) || 1
      const rest = 5.4
      const diff = (dist - rest) / dist
      if (i === 1) {
        b.x -= dx * diff
        b.y -= dy * diff
      } else {
        a.x += dx * diff * 0.5
        a.y += dy * diff * 0.5
        b.x -= dx * diff * 0.5
        b.y -= dy * diff * 0.5
      }
    }
  }
}
