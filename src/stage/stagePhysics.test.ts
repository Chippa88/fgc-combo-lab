import { describe, expect, it } from 'vitest'
import { getGame } from '../data/games'
import type { MoveData } from '../data/frameData'
import { TrainerEngine } from '../engine/trainer'
import type { TrialDef } from '../engine/types'
import type { GameId } from '../engine/types'
import { getMoveVisualSpec, type MoveVisualSpec } from './moveVisualMapper'
import {
  HITSTOP_BANDS,
  STAGE_GRAVITY,
  authenticHitstopFrames,
  createStagePhysics,
  dropShadowMetrics,
  hitWeightFromSpec,
} from './stagePhysics'
import { presentationVfx, vfxStyleForPack } from './stageVfx'

function move(partial: Partial<MoveData> & Pick<MoveData, 'notation' | 'name'>): MoveData {
  return {
    category: 'normal',
    ...partial,
  }
}

function specFor(partial: Partial<MoveData> & Pick<MoveData, 'notation' | 'name'>, gameId: GameId = 'sf6'): MoveVisualSpec {
  return getMoveVisualSpec(move(partial), gameId)
}

const LIGHT = specFor({ notation: '5LP', name: 'Stand LP', guard: 'mid' })
const MEDIUM = specFor({ notation: '5MP', name: 'Stand MP', guard: 'mid' })
const HEAVY = specFor({ notation: '5HP', name: 'Stand HP', guard: 'mid' })
const LAUNCHER = specFor({ notation: '2H', name: 'Launcher', guard: 'mid' }, 'strive')
const SWEEP = specFor({ notation: '2HK', name: 'Sweep', guard: 'low' })
const SUPER = specFor({
  notation: '236236P',
  name: 'Shinku Hadoken',
  category: 'super',
  guard: 'mid',
})
const THROW = specFor({ notation: 'LP+LK', name: 'Shoulder Throw', category: 'throw', guard: 'throw' })
const OVERHEAD = specFor({ notation: '6HP', name: 'Overhead', guard: 'OH' })

const LINK_TRIAL: TrialDef = {
  id: 'hitstop-link',
  name: 'Hitstop Link',
  difficulty: 'Easy',
  summary: 'Two hits',
  steps: [
    { id: 'a', name: 'st.LP', notation: 'LP', motion: 'none', buttons: ['LP'] },
    { id: 'b', name: 'st.MP', notation: 'MP', motion: 'none', buttons: ['MP'] },
  ],
}

function emptyInput() {
  return { left: false, right: false, up: false, down: false, buttons: [] as string[] }
}

function press(button: string) {
  return { left: false, right: false, up: false, down: false, buttons: [button] }
}

describe('authentic hitstop freeze frames', () => {
  it('maps light, medium, heavy/launcher, and super impacts onto the requested frame bands', () => {
    expect(hitWeightFromSpec(LIGHT)).toBe('light')
    expect(hitWeightFromSpec(MEDIUM)).toBe('medium')
    expect(hitWeightFromSpec(HEAVY)).toBe('heavy')
    expect(hitWeightFromSpec(LAUNCHER)).toBe('heavy')
    expect(hitWeightFromSpec(SUPER)).toBe('super')

    const light = authenticHitstopFrames(LIGHT)
    const medium = authenticHitstopFrames(MEDIUM)
    const heavy = authenticHitstopFrames(HEAVY)
    const launcher = authenticHitstopFrames(LAUNCHER)
    const counter = authenticHitstopFrames(MEDIUM, { counter: true })
    const superHit = authenticHitstopFrames(SUPER)

    expect(light).toBeGreaterThanOrEqual(HITSTOP_BANDS.light.min)
    expect(light).toBeLessThanOrEqual(HITSTOP_BANDS.light.max)
    expect(medium).toBeGreaterThanOrEqual(HITSTOP_BANDS.medium.min)
    expect(medium).toBeLessThanOrEqual(HITSTOP_BANDS.medium.max)
    expect(heavy).toBeGreaterThanOrEqual(HITSTOP_BANDS.heavy.min)
    expect(heavy).toBeLessThanOrEqual(HITSTOP_BANDS.heavy.max)
    expect(launcher).toBeGreaterThanOrEqual(HITSTOP_BANDS.heavy.min)
    expect(launcher).toBeLessThanOrEqual(HITSTOP_BANDS.heavy.max)
    expect(counter).toBeGreaterThanOrEqual(HITSTOP_BANDS.heavy.min)
    expect(counter).toBeLessThanOrEqual(HITSTOP_BANDS.heavy.max)
    expect(superHit).toBeGreaterThanOrEqual(HITSTOP_BANDS.super.min)
    expect(superHit).toBeLessThanOrEqual(HITSTOP_BANDS.super.max)
    expect(Number.isInteger(light)).toBe(true)
    expect(Number.isInteger(superHit)).toBe(true)
  })

  it('counts hitstop down in integer 60 Hz ticks and freezes pose progression', () => {
    const physics = createStagePhysics()
    physics.catchUpTo(10)
    physics.notePosePlayhead(4)
    physics.onImpact({ spec: MEDIUM, outcome: 'hit', facing: 1 })

    const frames = authenticHitstopFrames(MEDIUM)
    expect(physics.state.hitstopRemaining).toBe(frames)
    expect(physics.state.poseFrozen).toBe(true)
    expect(physics.state.posePlayhead).toBe(4)

    for (let i = 1; i < frames; i += 1) {
      physics.catchUpTo(10 + i)
      physics.notePosePlayhead(4 + i)
      expect(physics.state.hitstopRemaining).toBe(frames - i)
      expect(physics.state.poseFrozen).toBe(true)
      expect(physics.state.posePlayhead).toBe(4)
      expect(physics.state.tick).toBe(10 + i)
    }

    physics.catchUpTo(10 + frames)
    physics.notePosePlayhead(4 + frames)
    expect(physics.state.hitstopRemaining).toBe(0)
    expect(physics.state.poseFrozen).toBe(false)
    expect(physics.state.posePlayhead).toBe(4 + frames)
  })

  it('applies deterministic 2–4px P2 micro-shake and a tiny stage punch during hitstop', () => {
    const run = () => {
      const physics = createStagePhysics()
      physics.catchUpTo(1)
      physics.onImpact({ spec: HEAVY, outcome: 'hit', facing: 1 })
      const samples: Array<{ shake: number; punch: number }> = []
      const frames = authenticHitstopFrames(HEAVY)
      for (let i = 0; i < frames; i += 1) {
        samples.push({ shake: physics.state.p2ShakeX, punch: physics.state.stagePunchX })
        physics.catchUpTo(2 + i)
      }
      return samples
    }

    const a = run()
    const b = run()
    expect(a).toEqual(b)
    expect(a.length).toBeGreaterThan(0)
    for (const sample of a) {
      expect(Math.abs(sample.shake)).toBeGreaterThanOrEqual(2)
      expect(Math.abs(sample.shake)).toBeLessThanOrEqual(4)
      expect(Math.abs(sample.punch)).toBeGreaterThan(0)
      expect(Math.abs(sample.punch)).toBeLessThanOrEqual(2)
    }
    expect(a.some((sample, i) => i > 0 && sample.shake !== a[i - 1].shake)).toBe(true)
  })

  it('keeps trainer inputs, the input buffer, and combo timing live during hitstop', () => {
    const engine = new TrainerEngine(getGame('sf6'))
    engine.armTrial(LINK_TRIAL)
    const physics = createStagePhysics()

    let now = 0
    const first = engine.tick(press('LP'), now)
    const firstFrame = first.frame
    const firstStep = first.trial.stepIndex
    physics.catchUpTo(firstFrame)
    physics.onImpact({ spec: LIGHT, outcome: 'hit', facing: 1 })
    expect(firstStep).toBe(1)
    expect(physics.state.poseFrozen).toBe(true)

    now += 16
    engine.tick(emptyInput(), now)
    physics.catchUpTo(engine.frame)

    now += 16
    const buffered = engine.tick(press('MP'), now)
    const bufferedFrame = buffered.frame
    const bufferedStep = buffered.trial.stepIndex
    const bufferedStatus = buffered.trial.status
    physics.catchUpTo(bufferedFrame)
    expect(physics.state.poseFrozen).toBe(true)
    expect(bufferedStep).toBe(2)
    expect(bufferedStatus).toBe('success')
    expect(bufferedFrame).toBe(firstFrame + 2)
    expect(physics.state.tick).toBe(bufferedFrame)
  })

  it('produces identical physics after the same integer ticks regardless of catch-up batching', () => {
    const stepped = createStagePhysics()
    const batched = createStagePhysics()
    stepped.catchUpTo(1)
    batched.catchUpTo(1)
    stepped.onImpact({ spec: LAUNCHER, outcome: 'hit', facing: 1 })
    batched.onImpact({ spec: LAUNCHER, outcome: 'hit', facing: 1 })

    for (let frame = 2; frame <= 48; frame += 1) stepped.catchUpTo(frame)
    batched.catchUpTo(48)

    expect(batched.state.tick).toBe(stepped.state.tick)
    expect(batched.state.dummy).toEqual(stepped.state.dummy)
    expect(batched.state.hitstopRemaining).toBe(stepped.state.hitstopRemaining)
    expect(batched.state.p2ShakeX).toBe(stepped.state.p2ShakeX)
  })
})

describe('P2 sandbag juggle physics', () => {
  it('launches on a parabolic arc, peaks, falls with gravity, and recovers on the ground', () => {
    const physics = createStagePhysics()
    physics.catchUpTo(1)
    physics.onImpact({ spec: LAUNCHER, outcome: 'hit', facing: 1 })

    const hitstop = authenticHitstopFrames(LAUNCHER)
    for (let i = 1; i <= hitstop; i += 1) physics.catchUpTo(1 + i)
    expect(physics.state.dummy.grounded).toBe(false)
    expect(physics.state.dummy.y).toBeGreaterThan(0)
    expect(physics.state.dummy.vy).toBeLessThan(0)

    let apex = physics.state.dummy.y
    let apexTick = physics.state.tick
    let sawDescent = false
    let landed = false
    const startX = physics.state.dummy.x

    for (let i = 0; i < 90; i += 1) {
      const prevY = physics.state.dummy.y
      const prevVy = physics.state.dummy.vy
      physics.catchUpTo(physics.state.tick + 1)
      if (!physics.state.dummy.grounded) {
        expect(physics.state.dummy.vy).toBeCloseTo(prevVy + STAGE_GRAVITY, 5)
      }
      if (physics.state.dummy.y > apex) {
        apex = physics.state.dummy.y
        apexTick = physics.state.tick
      }
      if (physics.state.tick > apexTick && physics.state.dummy.y < prevY) sawDescent = true
      if (physics.state.dummy.grounded && physics.state.dummy.y === 0) {
        landed = true
        break
      }
    }

    expect(apex).toBeGreaterThan(24)
    expect(sawDescent).toBe(true)
    expect(landed).toBe(true)
    expect(physics.state.dummy.vy).toBe(0)
    expect(Math.abs(physics.state.dummy.x)).toBeGreaterThan(Math.abs(startX) * 0.2)

    const recovery = physics.state.dummy.recoveryRemaining
    expect(recovery).toBeGreaterThan(0)
    for (let i = 0; i < recovery; i += 1) physics.catchUpTo(physics.state.tick + 1)
    expect(physics.state.dummy.recoveryRemaining).toBe(0)
    expect(physics.state.dummy.grounded).toBe(true)
  })

  it('decays horizontal pushback with friction every 60 Hz tick', () => {
    const physics = createStagePhysics()
    physics.catchUpTo(1)
    physics.onImpact({ spec: HEAVY, outcome: 'hit', facing: 1 })
    const hitstop = authenticHitstopFrames(HEAVY)
    physics.catchUpTo(1 + hitstop)
    const vx0 = Math.abs(physics.state.dummy.vx)
    expect(vx0).toBeGreaterThan(0)

    physics.catchUpTo(physics.state.tick + 1)
    const vx1 = Math.abs(physics.state.dummy.vx)
    physics.catchUpTo(physics.state.tick + 1)
    const vx2 = Math.abs(physics.state.dummy.vx)
    expect(vx1).toBeLessThan(vx0)
    expect(vx2).toBeLessThan(vx1)
  })

  it('pops aerials, knocks down sweeps, and wall-bounces rush impacts', () => {
    const aerial = createStagePhysics()
    aerial.catchUpTo(1)
    aerial.onImpact({
      spec: specFor({ notation: 'j.HP', name: 'Jump HP', guard: 'high' }),
      outcome: 'hit',
      facing: 1,
    })
    aerial.catchUpTo(1 + authenticHitstopFrames(specFor({ notation: 'j.HP', name: 'Jump HP', guard: 'high' })))
    expect(aerial.state.dummy.grounded).toBe(false)
    expect(aerial.state.dummy.y).toBeGreaterThan(0)

    const sweep = createStagePhysics()
    sweep.catchUpTo(1)
    sweep.onImpact({ spec: SWEEP, outcome: 'hit', facing: 1 })
    sweep.catchUpTo(1 + authenticHitstopFrames(SWEEP))
    expect(sweep.state.dummy.knockdown).toBe(true)

    const rushSpec = specFor({ notation: '236HP', name: 'Burning Knuckle', category: 'special', guard: 'mid' })
    const rush = createStagePhysics()
    rush.catchUpTo(1)
    rush.onImpact({ spec: rushSpec, outcome: 'hit', facing: 1, wallBounce: true })
    rush.catchUpTo(1 + authenticHitstopFrames(rushSpec))
    expect(Math.abs(rush.state.dummy.vx)).toBeGreaterThan(2)
    expect(rush.state.dummy.wallBounce).toBe(true)
  })

  it('resets dummy physics between trials and on explicit reset', () => {
    const physics = createStagePhysics()
    physics.catchUpTo(1)
    physics.onImpact({ spec: LAUNCHER, outcome: 'hit', facing: 1 })
    physics.catchUpTo(20)
    expect(physics.state.dummy.y).toBeGreaterThan(0)

    physics.reset()
    expect(physics.state.dummy).toEqual({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      grounded: true,
      recoveryRemaining: 0,
      knockdown: false,
      wallBounce: false,
    })
    expect(physics.state.hitstopRemaining).toBe(0)
    expect(physics.state.poseFrozen).toBe(false)
    expect(physics.state.hitzone).toBeNull()
  })
})

describe('hitzones, drop shadows, and per-game VFX', () => {
  it('flashes the mapped high/mid/low/throw hitzone on impact', () => {
    const cases: Array<{ spec: MoveVisualSpec; zone: 'high' | 'mid' | 'low' | 'throw' }> = [
      { spec: OVERHEAD, zone: 'high' },
      { spec: MEDIUM, zone: 'mid' },
      { spec: SWEEP, zone: 'low' },
      { spec: THROW, zone: 'throw' },
    ]
    for (const entry of cases) {
      const physics = createStagePhysics()
      physics.catchUpTo(1)
      physics.onImpact({ spec: entry.spec, outcome: 'hit', facing: 1 })
      expect(physics.state.hitzone).toBe(entry.zone)
      expect(physics.state.hitzoneVisible).toBe(true)
    }
  })

  it('shrinks and softens the grounded drop-shadow as P2 rises', () => {
    const ground = dropShadowMetrics(0)
    const mid = dropShadowMetrics(40)
    const high = dropShadowMetrics(90)
    expect(ground.rx).toBeGreaterThan(mid.rx)
    expect(mid.rx).toBeGreaterThan(high.rx)
    expect(ground.alpha).toBeGreaterThan(mid.alpha)
    expect(mid.alpha).toBeGreaterThan(high.alpha)
    expect(high.rx).toBeGreaterThan(0)
    expect(high.alpha).toBeGreaterThan(0)
  })

  it('maps each visualProfile pack onto the requested hitspark family', () => {
    expect(vfxStyleForPack('arc_slash_heavy')).toBe('cel_slash')
    expect(vfxStyleForPack('melty_circuit')).toBe('cel_slash')
    expect(vfxStyleForPack('tekken_electric')).toBe('electric_burst')
    expect(vfxStyleForPack('sf6_paint')).toBe('ink_paint')
    expect(vfxStyleForPack('snk_flame')).toBe('combat_flash')
    expect(vfxStyleForPack('tag_burst')).toBe('combat_flash')

    expect(presentationVfx(specFor({ notation: '5P', name: 'Punch' }, 'strive')).style).toBe('cel_slash')
    expect(presentationVfx(specFor({ notation: 'A', name: 'A Normal' }, 'mbtl')).style).toBe('cel_slash')
    expect(presentationVfx(specFor({ notation: 'A', name: 'A Normal' }, 'bbcf')).style).toBe('cel_slash')
    expect(presentationVfx(specFor({ notation: '1', name: 'Jab' }, 'tekken8')).style).toBe('electric_burst')
    expect(presentationVfx(LIGHT).style).toBe('ink_paint')
    expect(presentationVfx(specFor({ notation: '1', name: 'Front Punch' }, 'mk1')).style).toBe('combat_flash')
  })

  it('spawns rose petals on frame-clean hits and suppresses noisy VFX in stealth or reduced motion', () => {
    const clean = createStagePhysics()
    clean.catchUpTo(1)
    clean.onImpact({ spec: MEDIUM, outcome: 'hit', facing: 1, frameClean: true })
    expect(clean.state.petalCount).toBeGreaterThan(0)
    expect(clean.state.flashesEnabled).toBe(true)

    const stealth = createStagePhysics()
    stealth.setPresentationFlags({ stealth: true, reducedMotion: false })
    stealth.catchUpTo(1)
    stealth.onImpact({ spec: MEDIUM, outcome: 'hit', facing: 1, frameClean: true })
    expect(stealth.state.hitzoneVisible).toBe(true)
    expect(stealth.state.hitzone).toBe('mid')
    expect(stealth.state.petalCount).toBe(0)
    expect(stealth.state.flashesEnabled).toBe(false)
    expect(stealth.state.spark).toBeNull()

    const reduced = createStagePhysics()
    reduced.setPresentationFlags({ stealth: false, reducedMotion: true })
    reduced.catchUpTo(1)
    reduced.onImpact({ spec: MEDIUM, outcome: 'hit', facing: 1, frameClean: true })
    expect(reduced.state.hitzoneVisible).toBe(true)
    expect(reduced.state.petalCount).toBe(0)
    expect(reduced.state.flashesEnabled).toBe(false)

    const mapped = presentationVfx(MEDIUM, { stealth: true, reducedMotion: false, frameClean: true })
    expect(mapped.hitzoneVisible).toBe(true)
    expect(mapped.flashesEnabled).toBe(false)
    expect(mapped.petalsEnabled).toBe(false)
  })
})
