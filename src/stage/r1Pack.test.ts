import { readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  R1_FIGHTER_POSES,
  R1_PARTNER_STATES,
  R1_PLACEMENT,
  actorDrawRect,
  fitStagePlate,
  mapFighterPose,
  mapPartnerState,
  resolvePoseImage,
} from './r1Pack'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

describe('R1 runtime pack binding', () => {
  it('loads placement anchors for six fighter poses and three partner states', () => {
    expect(R1_PLACEMENT.designSize).toEqual([1280, 720])
    expect(R1_PLACEMENT.referenceFloorY).toBe(480)
    expect(R1_PLACEMENT.camera.drawAt).toEqual([0, 0, 1280, 576])
    for (const id of [...R1_FIGHTER_POSES, ...R1_PARTNER_STATES]) {
      expect(R1_PLACEMENT.poses[id].anchorType).toBe('floor')
      const file = resolve(ROOT, 'public', R1_PLACEMENT.poses[id].path)
      expect(readFileSync(file).byteLength).toBeGreaterThan(1000)
    }
    expect(R1_PLACEMENT.poses.idle.width).toBe(212)
    expect(R1_PLACEMENT.poses.idle.height).toBe(318)
  })

  it('falls back to idle art when a requested pose is missing', () => {
    expect(mapFighterPose('stand_light', false)).toBe('stand_jab')
    expect(mapFighterPose('crouch_low_sweep', false)).toBe('crouch_kick')
    expect(mapFighterPose('stand_medium', false)).toBe('knee_strike')
    expect(mapFighterPose('stand_heavy', false)).toBe('high_kick')
    expect(mapFighterPose('jump_air', false)).toBe('idle_stance')
    expect(mapPartnerState({ success: true, reacting: false })).toBe('wink')
    expect(mapPartnerState({ success: false, reacting: true })).toBe('hit_heavy')
    expect(resolvePoseImage({ idle_stance: 'guard' }, 'high_kick', 'idle_stance')).toBe('guard')
  })

  it('pins both actors to the floor and mirrors around the stage point', () => {
    const layout = fitStagePlate(1280, 432)
    const fighter = actorDrawRect(R1_PLACEMENT.poses.idle_stance, layout.fighterX, layout.floorY, layout.scale, 1)
    const partner = actorDrawRect(R1_PLACEMENT.poses.idle, layout.partnerX, layout.floorY, layout.scale, 1)
    expect(fighter.y + fighter.height).toBeGreaterThan(layout.floorY - 8)
    expect(partner.y + partner.height).toBeGreaterThan(layout.floorY - 8)
    const mirrored = actorDrawRect(R1_PLACEMENT.poses.idle_stance, layout.fighterX, layout.floorY, layout.scale, -1)
    expect(mirrored.mirror).toBe(true)
    expect(mirrored.x + mirrored.width - R1_PLACEMENT.poses.idle_stance.anchorPx[0] * R1_PLACEMENT.poses.idle_stance.scale * layout.scale).toBeCloseTo(
      layout.fighterX,
      5,
    )
  })

  it('ships local Barlow Condensed fonts, OFL, and HUD SVGs without EXIF', () => {
    const fonts = readdirSync(resolve(ROOT, 'public/fonts'))
    expect(fonts).toEqual(expect.arrayContaining(['BarlowCondensed_700Bold.woff2', 'BarlowCondensed_700Bold_Italic.woff2', 'OFL.txt']))
    const hud = readdirSync(resolve(ROOT, 'public/hud')).filter((name) => name.endsWith('.svg'))
    expect(hud.length).toBeGreaterThanOrEqual(25)
    for (const rel of [
      'assets/stage/rose-hall.webp',
      'assets/oc/sprites/idle_stance.webp',
      'assets/dummy/mascot/idle.webp',
      'assets/dummy/mascot/wink.webp',
    ]) {
      const buf = readFileSync(resolve(ROOT, 'public', rel))
      expect(buf.includes(Buffer.from('Exif'))).toBe(false)
      expect(buf.toString('latin1')).not.toMatch(/gmail\.com|copyright|created by/i)
    }
  })
})
