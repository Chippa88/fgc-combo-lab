import { readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { GAME_IDS } from '../engine/types'
import { getMoveVisualSpec } from './moveVisualMapper'
import {
  bagAnchorOffset,
  bagBodyHeight,
  dummyContactY,
  dummyHitzoneCenter,
  dummyRenderedHeight,
  mascotHorizontalReach,
  mascotPixelScale,
  mascotPivot,
  mascotScaleMatchingP1,
  p1StandingHeight,
  pendulumAmplitude,
  selectMascotState,
} from './dummyMascot'
import { assembleOcRig, createHairSpring, OC_ALL_PART_IDS, OC_ATLAS, OC_PART_IDS } from './ocRig'
import { selectOcSwaps } from './ocSwap'
import { sampleFighterPose } from '../ui/fighterRig'
import { stageAssetUrls } from './assetCatalog'
import { trainingRoomCoverRect } from './stageArt'
import { cutInBanner, cutInDuration, cutInLevelForLabel, cutInLevelForSpec, cutInStageAt } from './superCutIn'
import { eventSprite, hitSpriteForProfile } from './vfxSprites'
import { getVisualProfile } from './moveVisualMapper'
import { presentationVfx } from './stageVfx'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

describe('V2 asset pack privacy and completeness', () => {
  it('ships 67 WebP files and a rig manifest with no EXIF or personal names', () => {
    const files = readdirSync(resolve(ROOT, 'public/assets'), { recursive: true })
      .map(String)
      .filter((name) => name.endsWith('.webp'))
    expect(files).toHaveLength(67)
    expect(stageAssetUrls()).toHaveLength(67)
    expect(files.some((name) => name.endsWith('oc/sprites/idle_stance.webp') || name.endsWith('sprites/idle_stance.webp'))).toBe(true)
    expect(files.some((name) => name.includes('hud/p1-avatar.webp') || name.endsWith('p1-avatar.webp'))).toBe(true)
    expect(OC_PART_IDS).toHaveLength(12)
    expect(files.some((name) => name.endsWith('oc-parts-atlas.webp'))).toBe(true)
    for (const rel of files) {
      const buf = readFileSync(resolve(ROOT, 'public/assets', rel))
      expect(buf.includes(Buffer.from('Exif'))).toBe(false)
      expect(buf.includes(Buffer.from('EXIF'))).toBe(false)
      const text = buf.toString('latin1')
      expect(text).not.toMatch(/gmail\.com|copyright|created by/i)
    }
    const manifest = readFileSync(resolve(ROOT, 'src/stage/rigManifest.json'), 'utf8')
    expect(manifest).not.toMatch(/gmail\.com|copyright|author/i)
  })
})

describe('P2 heavy-bag mascot frame truth', () => {
  it('anchors the leather bag body, not the chain stub, and keeps sway amplitudes honest', () => {
    expect(bagBodyHeight('idle')).toBeLessThan(318)
    expect(bagAnchorOffset('idle').y).toBeCloseTo(0.984 * 318, 5)
    expect(pendulumAmplitude('hit_light')).toBe(6)
    expect(pendulumAmplitude('hit_heavy')).toBe(11)
    expect(pendulumAmplitude('block')).toBe(4)
    expect(mascotPivot('hit_light', true).mode).toBe('pendulum')
    expect(mascotPivot('juggle', false).mode).toBe('center')
    expect(mascotPivot('knockdown', true).mode).toBe('floor')
    expect(mascotPixelScale(2)).toBeCloseTo(164 / 318, 5)
    expect(dummyRenderedHeight(1.5)).toBeCloseTo(p1StandingHeight(1.5), 5)
    expect(dummyRenderedHeight(1.5) / p1StandingHeight(1.5)).toBeGreaterThanOrEqual(0.95)
    expect(dummyRenderedHeight(1.5) / p1StandingHeight(1.5)).toBeLessThanOrEqual(1.05)
    expect(mascotPixelScale(mascotScaleMatchingP1(1.5)) * 318).toBeCloseTo(p1StandingHeight(1.5), 5)
    expect(dummyHitzoneCenter('low')).toBeLessThan(dummyHitzoneCenter('mid'))
    expect(dummyHitzoneCenter('mid')).toBeLessThan(dummyHitzoneCenter('high'))
    expect(dummyContactY(300, 0, 200, 'low')).toBeCloseTo(300 - 200 * 0.22, 5)
    expect(dummyContactY(300, 40, 200, 'high')).toBeCloseTo(300 - 40 - 200 * 0.76, 5)
    expect(mascotHorizontalReach('knockdown', 318)).toBeGreaterThan(mascotHorizontalReach('idle', 318))
    expect(mascotHorizontalReach('juggle', 270)).toBeGreaterThan(120)
  })

  it('covers the stage with a bottom-center training-room crop and no top gap', () => {
    const wide = trainingRoomCoverRect(2100, 900, 1000, 400)
    expect(wide.dy + wide.dh).toBeCloseTo(400, 5)
    expect(wide.dy).toBeLessThanOrEqual(0)
    expect(wide.dx).toBeLessThanOrEqual(0)
    const tall = trainingRoomCoverRect(2100, 900, 374, 420)
    expect(tall.dy + tall.dh).toBeCloseTo(420, 5)
    expect(tall.dy).toBeLessThanOrEqual(0)
  })

  it('selects idle, hit, block, juggle, knockdown, perfect, and whiff states', () => {
    expect(selectMascotState({ grounded: true, knockdown: false, airborne: false, outcome: null, weight: 'medium', perfect: false, recoveryRemaining: 0 })).toBe('idle')
    expect(selectMascotState({ grounded: true, knockdown: false, airborne: false, outcome: 'hit', weight: 'light', perfect: false, recoveryRemaining: 0 })).toBe('hit_light')
    expect(selectMascotState({ grounded: true, knockdown: false, airborne: false, outcome: 'hit', weight: 'heavy', perfect: false, recoveryRemaining: 0 })).toBe('hit_heavy')
    expect(selectMascotState({ grounded: true, knockdown: false, airborne: false, outcome: 'block', weight: 'medium', perfect: false, recoveryRemaining: 0 })).toBe('block')
    expect(selectMascotState({ grounded: false, knockdown: false, airborne: true, outcome: 'hit', weight: 'heavy', perfect: false, recoveryRemaining: 0 })).toBe('juggle')
    expect(selectMascotState({ grounded: true, knockdown: true, airborne: false, outcome: 'hit', weight: 'heavy', perfect: false, recoveryRemaining: 8 })).toBe('knockdown')
    expect(selectMascotState({ grounded: true, knockdown: false, airborne: false, outcome: 'hit', weight: 'medium', perfect: true, recoveryRemaining: 0 })).toBe('perfect')
    expect(selectMascotState({ grounded: true, knockdown: false, airborne: false, outcome: 'whiff', weight: 'medium', perfect: false, recoveryRemaining: 0 })).toBe('whiff')
  })
})

describe('P1 12-part OC rig assembly', () => {
  it('keeps a uniform part scale and connects limb joints with no gaps', () => {
    const pose = sampleFighterPose('idle', { phase: 'idle', t: 0, bob: 0 })
    const assembly = assembleOcRig(pose, createHairSpring(), createHairSpring())
    expect(assembly.bones).toHaveLength(12)
    expect(new Set(assembly.bones.map((bone) => bone.scale)).size).toBe(1)
    const gap = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y)
    const thighBack = assembly.bones.find((bone) => bone.part === 'thigh_back')
    const shinBack = assembly.bones.find((bone) => bone.part === 'shin_back')
    const thighFront = assembly.bones.find((bone) => bone.part === 'thigh_front')
    const shinFront = assembly.bones.find((bone) => bone.part === 'shin_front')
    const upper = assembly.bones.find((bone) => bone.part === 'upper_arm')
    const forearm = assembly.bones.find((bone) => bone.part === 'forearm_punch')
    const head = assembly.bones.find((bone) => bone.part === 'head')
    const torso = assembly.bones.find((bone) => bone.part === 'torso')
    expect(thighBack && shinBack && gap(shinBack.origin, assembly.joints.kneeBack)).toBeLessThan(2)
    expect(thighFront && shinFront && gap(shinFront.origin, assembly.joints.kneeFront)).toBeLessThan(2)
    expect(upper && forearm && gap(forearm.origin, assembly.joints.elbowFront)).toBeLessThan(2)
    expect(head && torso && gap(head.origin, assembly.joints.neck)).toBeLessThan(0.001)
    expect(assembly.joints.ankleFront.y).toBeGreaterThan(-2)
    expect(assembly.joints.ankleFront.y).toBeLessThan(2)
  })

  it('maps atlas frames for all 20 parts and swaps limbs from the 32-move taxonomy', () => {
    expect(OC_ALL_PART_IDS).toHaveLength(20)
    expect(OC_ATLAS?.file).toBe('assets/oc/oc-parts-atlas.webp')
    expect(Object.keys(OC_ATLAS?.frames ?? {})).toHaveLength(20)
    const pose = sampleFighterPose('dp_rising_aa', { phase: 'active', t: 1, bob: 0 })
    const swaps = selectOcSwaps({
      poseId: 'dp_rising_aa',
      archetypeId: 'rising_dp',
      phase: 'active',
    })
    expect(swaps.forearm).toBe('uppercut_forearm')
    expect(swaps.head).toBe('head_shout')
    expect(swaps.backArm).toBe('back_guard_arm')
    const assembly = assembleOcRig(pose, createHairSpring(), createHairSpring(), swaps)
    expect(assembly.bones.some((bone) => bone.part === 'uppercut_forearm')).toBe(true)
    expect(assembly.bones.some((bone) => bone.part === 'head_shout')).toBe(true)
    expect(assembly.bones.some((bone) => bone.part === 'back_guard_arm')).toBe(true)
    const kick = selectOcSwaps({ poseId: 'crouch_low_sweep', archetypeId: 'crouch_sweep', phase: 'active' })
    expect(kick.shin).toBe('extended_kick_shin')
    const axe = selectOcSwaps({ poseId: 'overhead', archetypeId: 'overhead', phase: 'active' })
    expect(axe.shin).toBe('heel_axe_kick_shin')
    const grab = selectOcSwaps({ poseId: 'command_grab_throw', archetypeId: 'command_grab', phase: 'active' })
    expect(grab.forearm).toBe('grab_forearm')
    const palm = selectOcSwaps({ poseId: 'fireball_proj', archetypeId: 'fireball_projectile', phase: 'active' })
    expect(palm.forearm).toBe('palm_strike_forearm')
    const miss = selectOcSwaps({ poseId: 'stand_medium', phase: 'recovery', trialStatus: 'fail' })
    expect(miss.head).toBe('head_hitstun')
  })
})

describe('per-game VFX sprites and super cut-ins', () => {
  it('maps visual profiles onto the 8-sprite pack', () => {
    expect(hitSpriteForProfile(getVisualProfile('sf6'))).toBe('hit_crimson')
    expect(hitSpriteForProfile(getVisualProfile('tekken8'))).toBe('electric_cyan')
    expect(hitSpriteForProfile(getVisualProfile('strive'))).toBe('slash_pink')
    expect(hitSpriteForProfile(getVisualProfile('mbtl'))).toBe('slash_pink')
    expect(hitSpriteForProfile(getVisualProfile('mk1'))).toBe('swipe_silver')
    expect(eventSprite('block', getVisualProfile('sf6'))).toBe('guard_hex')
    expect(eventSprite('perfect', getVisualProfile('sf6'))).toBe('petals_perfect')
    expect(eventSprite('landing', getVisualProfile('sf6'))).toBe('dust_puff')
    expect(eventSprite('super', getVisualProfile('tekken8'))).toBe('aura_crimson')
  })

  it('uses per-game banner text and suppresses cut-ins in stealth', () => {
    expect(cutInBanner('bbcf', 1)).toBe('ARC DRIVE')
    expect(cutInBanner('mbtl', 3)).toBe('INFINITE WORTH')
    expect(cutInBanner('sf6', 3)).toBe('CRITICAL ART')
    expect(cutInBanner('strive', 3)).toBe('OVERDRIVE')
    expect(cutInBanner('tekken8', 3)).toBe('RAGE ART')
    expect(cutInDuration('full')).toBe(48)
    expect(cutInDuration('fast')).toBe(12)
    expect(cutInDuration('stealth')).toBe(0)
    expect(cutInStageAt(0, 48)?.stage).toBe(1)
    expect(cutInStageAt(20, 48)?.backdrop).toBe(0.85)
    const superSpec = getMoveVisualSpec(
      { id: 's', name: 'Shinku Hadoken', notation: '236236P', category: 'super', startup: null, active: null, recovery: null, total: null, onHit: null, onBlock: null, damage: null, guard: 'mid', cancel: null, notes: null },
      'sf6',
    )
    expect(cutInLevelForSpec(superSpec, '236236P', 'Shinku Hadoken')).toBe(3)
    expect(cutInLevelForSpec(superSpec, '236HP', 'Shinku Hadoken')).toBe(1)
    expect(cutInLevelForLabel('HP + HK', 'Drive Impact')).toBe(1)
    expect(cutInLevelForLabel('236236HP', 'Shinku Hadoken')).toBe(3)
    const quiet = presentationVfx(superSpec, { stealth: true, frameClean: true })
    expect(quiet.flashesEnabled).toBe(false)
    expect(quiet.petalsEnabled).toBe(false)
  })

  it('keeps a banner for every game', () => {
    for (const gameId of GAME_IDS) {
      expect(cutInBanner(gameId, 1).length).toBeGreaterThan(0)
      expect(cutInBanner(gameId, 3).length).toBeGreaterThan(0)
    }
  })
})
