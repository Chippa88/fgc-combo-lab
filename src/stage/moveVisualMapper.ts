import type { MoveData } from '../data/frameData'
import type { GameId } from '../engine/types'

export const MARTIAL_ARCHETYPE_IDS = [
  'stand_light',
  'stand_medium',
  'stand_heavy',
  'crouch_light',
  'crouch_medium',
  'crouch_heavy',
  'jump_light',
  'jump_medium',
  'jump_heavy',
  'crouch_sweep',
  'low_poke',
  'overhead',
  'launcher',
  'anti_air_uppercut',
  'rising_dp',
  'fireball_projectile',
  'lunging_rush',
  'rekka_flurry',
  'spinning_kick',
  'command_grab',
  'normal_throw',
  'parry_armor',
  'air_special',
  'heat_drive_burst',
  'dash_step',
  'dive_kick',
  'charge_special',
  'unique_command',
  'teleport_warp',
  'install_stance',
  'counter_reversal',
  'ground_slam',
] as const

export type MartialArchetypeId = (typeof MARTIAL_ARCHETYPE_IDS)[number]

export const SUPER_FINISHER_IDS = [
  'super_rush_flurry',
  'super_beam_pillar',
  'super_cinematic_strike',
  'super_rising_launcher',
  'super_trap_aoe',
] as const

export type SuperFinisherArchetype = (typeof SUPER_FINISHER_IDS)[number]

export type VisualStance =
  | 'capcom_footsies'
  | 'tekken_3d'
  | 'anime_airdash'
  | 'tag_chaos'
  | 'mk_martial'

export type VisualCadence = 'stepped_anime' | 'fluid_60hz'
export type OutlineMode = 'thick_cel' | 'pixel_cel' | 'graphic_ink'
export type Hitzone = 'high' | 'mid' | 'low' | 'throw'

export interface GameVisualProfile {
  gameId: GameId
  stance: VisualStance
  cadence: VisualCadence
  outlineMode: OutlineMode
  vfxPack: string
  hitstopMultiplier: number
  justFrameEffect: string
  stageTheme: string
  superMotif: string
}

export interface MoveVisualSpec {
  archetypeId: MartialArchetypeId
  superFinisherArchetype?: SuperFinisherArchetype
  visualProfile: GameVisualProfile
  hitstopFrames: number
  jugglePopHeight: number
  hitzone: Hitzone
}

export const VISUAL_PROFILES: Record<GameId, GameVisualProfile> = {
  sf6: {
    gameId: 'sf6',
    stance: 'capcom_footsies',
    cadence: 'fluid_60hz',
    outlineMode: 'thick_cel',
    vfxPack: 'sf6_paint',
    hitstopMultiplier: 1,
    justFrameEffect: 'rose_burst_gold',
    stageTheme: 'sf6_night_grid',
    superMotif: 'sf6_graffiti_l3',
  },
  usf4: {
    gameId: 'usf4',
    stance: 'capcom_footsies',
    cadence: 'fluid_60hz',
    outlineMode: 'thick_cel',
    vfxPack: 'sf6_paint',
    hitstopMultiplier: 1.05,
    justFrameEffect: 'rose_burst_gold',
    stageTheme: 'usf4_sunset_dock',
    superMotif: 'sf6_graffiti_l3',
  },
  tekken8: {
    gameId: 'tekken8',
    stance: 'tekken_3d',
    cadence: 'fluid_60hz',
    outlineMode: 'graphic_ink',
    vfxPack: 'tekken_electric',
    hitstopMultiplier: 0.92,
    justFrameEffect: 'electric_blue_spark',
    stageTheme: 'tekken_arena_dusk',
    superMotif: 'tekken_crimson_lightning',
  },
  strive: {
    gameId: 'strive',
    stance: 'anime_airdash',
    cadence: 'stepped_anime',
    outlineMode: 'thick_cel',
    vfxPack: 'arc_slash_heavy',
    hitstopMultiplier: 1.18,
    justFrameEffect: 'rose_burst_gold',
    stageTheme: 'ggst_rock_stage',
    superMotif: 'ggst_overdrive',
  },
  bbcf: {
    gameId: 'bbcf',
    stance: 'anime_airdash',
    cadence: 'stepped_anime',
    outlineMode: 'thick_cel',
    vfxPack: 'arc_slash_heavy',
    hitstopMultiplier: 1.12,
    justFrameEffect: 'rose_burst_gold',
    stageTheme: 'bbcf_magic_library',
    superMotif: 'magic_circuit_slash',
  },
  mbtl: {
    gameId: 'mbtl',
    stance: 'anime_airdash',
    cadence: 'stepped_anime',
    outlineMode: 'pixel_cel',
    vfxPack: 'melty_circuit',
    hitstopMultiplier: 1.08,
    justFrameEffect: 'rose_burst_gold',
    stageTheme: 'mbtl_moon_circuit',
    superMotif: 'magic_circuit_slash',
  },
  dbfz: {
    gameId: 'dbfz',
    stance: 'anime_airdash',
    cadence: 'stepped_anime',
    outlineMode: 'thick_cel',
    vfxPack: 'arc_slash_heavy',
    hitstopMultiplier: 1.1,
    justFrameEffect: 'rose_burst_gold',
    stageTheme: 'dbfz_sky_arena',
    superMotif: 'ggst_overdrive',
  },
  cotw: {
    gameId: 'cotw',
    stance: 'capcom_footsies',
    cadence: 'fluid_60hz',
    outlineMode: 'thick_cel',
    vfxPack: 'snk_flame',
    hitstopMultiplier: 1.02,
    justFrameEffect: 'rose_burst_gold',
    stageTheme: 'cotw_southtown',
    superMotif: 'sf6_graffiti_l3',
  },
  '2xko': {
    gameId: '2xko',
    stance: 'tag_chaos',
    cadence: 'fluid_60hz',
    outlineMode: 'graphic_ink',
    vfxPack: 'tag_burst',
    hitstopMultiplier: 0.96,
    justFrameEffect: 'rose_burst_gold',
    stageTheme: '2xko_bridge',
    superMotif: 'exs_grid',
  },
  umvc3: {
    gameId: 'umvc3',
    stance: 'tag_chaos',
    cadence: 'stepped_anime',
    outlineMode: 'thick_cel',
    vfxPack: 'tag_burst',
    hitstopMultiplier: 1.06,
    justFrameEffect: 'rose_burst_gold',
    stageTheme: 'umvc3_daily_bugle',
    superMotif: 'exs_grid',
  },
  tokon: {
    gameId: 'tokon',
    stance: 'tag_chaos',
    cadence: 'stepped_anime',
    outlineMode: 'thick_cel',
    vfxPack: 'tag_burst',
    hitstopMultiplier: 1.04,
    justFrameEffect: 'rose_burst_gold',
    stageTheme: 'tokon_nyc_rooftop',
    superMotif: 'exs_grid',
  },
  mk1: {
    gameId: 'mk1',
    stance: 'mk_martial',
    cadence: 'fluid_60hz',
    outlineMode: 'graphic_ink',
    vfxPack: 'snk_flame',
    hitstopMultiplier: 1.14,
    justFrameEffect: 'rose_burst_gold',
    stageTheme: 'mk1_fire_temple',
    superMotif: 'tekken_crimson_lightning',
  },
}

const BUTTON_STRENGTH: Record<GameId, { light: string[]; medium: string[]; heavy: string[] }> = {
  sf6: { light: ['LP', 'LK'], medium: ['MP', 'MK'], heavy: ['HP', 'HK'] },
  usf4: { light: ['LP', 'LK'], medium: ['MP', 'MK'], heavy: ['HP', 'HK'] },
  tekken8: { light: ['1'], medium: ['2', '3'], heavy: ['4'] },
  strive: { light: ['P'], medium: ['K', 'S'], heavy: ['H', 'D'] },
  cotw: { light: ['A'], medium: ['B'], heavy: ['C', 'D'] },
  '2xko': { light: ['L'], medium: ['M'], heavy: ['H'] },
  bbcf: { light: ['A'], medium: ['B'], heavy: ['C', 'D'] },
  mbtl: { light: ['A'], medium: ['B'], heavy: ['C', 'D'] },
  dbfz: { light: ['L'], medium: ['M'], heavy: ['H', 'S'] },
  umvc3: { light: ['L'], medium: ['M'], heavy: ['H', 'S'] },
  mk1: { light: ['1'], medium: ['2', '3'], heavy: ['4'] },
  tokon: { light: ['L'], medium: ['M'], heavy: ['H', 'U'] },
}

const ANIME_LAUNCHER_GAMES: ReadonlySet<GameId> = new Set(['strive', 'bbcf', 'mbtl', 'dbfz', 'umvc3', 'tokon', '2xko'])

export function getVisualProfile(gameId: GameId): GameVisualProfile {
  return VISUAL_PROFILES[gameId]
}

function hay(move: MoveData): string {
  return `${move.notation} ${move.name} ${move.notes ?? ''} ${move.guard ?? ''} ${move.active ?? ''} ${move.cancel ?? ''}`
}

function compact(value: string): string {
  return value.toUpperCase().replace(/\s+/g, '')
}

function isAir(move: MoveData): boolean {
  const n = move.notation.trim()
  return /^(j\.|j[a-z0-9]|jump)/i.test(n) || /\b(jump|aerial|air)\b/i.test(move.name) || /^j[.\s]/i.test(move.name)
}

function isCrouch(move: MoveData, gameId: GameId): boolean {
  const n = move.notation.trim()
  if (/crouch/i.test(move.name) || /crouch/i.test(n)) return true
  if (gameId === 'mk1' && /^(d\+|d[1-4]\b)/i.test(n)) return true
  if (gameId === 'tekken8' && /^(d\+|db\+|fc\.|fc)/i.test(n)) return true
  return /^(cl\.)?2[a-z0-9]/i.test(n)
}

function hasButton(notation: string, name: string, id: string): boolean {
  const n = compact(notation)
  const label = name.toUpperCase()
  if (n === id) return true
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  if (new RegExp(`(?:^|[^A-Z])${escaped}$`).test(n)) return true
  const token = new RegExp(`(?:^|[^A-Z0-9])${escaped}(?:[^A-Z0-9]|$)`)
  return token.test(notation.toUpperCase()) || token.test(label)
}

function strengthOf(move: MoveData, gameId: GameId): 'light' | 'medium' | 'heavy' | null {
  const table = BUTTON_STRENGTH[gameId]
  const hit = (ids: string[]) => ids.some((id) => hasButton(move.notation, move.name, id))
  if (hit(table.heavy)) return 'heavy'
  if (hit(table.medium)) return 'medium'
  if (hit(table.light)) return 'light'
  if (/\b(light|jab|close lp|far lp|stand lp)\b/i.test(`${move.name} ${move.notation}`)) return 'light'
  if (/\b(medium|close mp|far mp|stand mp)\b/i.test(`${move.name} ${move.notation}`)) return 'medium'
  if (/\b(heavy|close hp|far hp|stand hp)\b/i.test(`${move.name} ${move.notation}`)) return 'heavy'
  return null
}

function isThrow(move: MoveData): boolean {
  if (move.category === 'throw') return true
  const guard = (move.guard ?? '').trim()
  if (/^throw$/i.test(guard) || /(^|,)t$/i.test(guard) || /(?:^|,)t(?:,|$)/i.test(guard)) return true
  return /\b(throw|command grab|air throw)\b/i.test(`${move.name} ${move.notation}`)
}

function isSuperMove(move: MoveData, gameId: GameId): boolean {
  if (move.category === 'super') return true
  const text = hay(move)
  if (/\b(super combo|ultra combo|hyper combo|arc drive|last arc|critical art|rage art)\b/i.test(text)) return true
  const n = compact(move.notation)
  if (n.includes('236236') || n.includes('214214')) return true
  if (gameId === 'usf4' && /ultra combo/i.test(`${move.notation} ${move.name}`)) return true
  if (gameId === 'umvc3' && /\bhyper\b/i.test(text)) return true
  if (gameId === 'mbtl' && /BC/i.test(move.notation) && /^(J)?(236|214|22|623)/i.test(compact(move.notation))) {
    return true
  }
  return false
}

function classifySuper(move: MoveData): SuperFinisherArchetype {
  const text = `${move.notation} ${move.name}`
  if (/nova|bomb|trap|mine|cemetery|storm|meteor|spirit bomb|aoe/i.test(text)) {
    return 'super_trap_aoe'
  }
  if (/hadoken|hadou|kamehameha|beam|laser|geyser|shoukou|shinku|power wave/i.test(text)) {
    return 'super_beam_pillar'
  }
  if (/shoryu|shoryuken|kouhou|upper|rising|volcanic|ryuenjin|dragon punch/i.test(text)) {
    return 'super_rising_launcher'
  }
  if (/rush|flurry|scissors|rave|rekka|barrage|buster|wolf|assault/i.test(text)) {
    return 'super_rush_flurry'
  }
  return 'super_cinematic_strike'
}

function classifyHitzone(move: MoveData, archetypeId: MartialArchetypeId): Hitzone {
  if (isThrow(move) || archetypeId === 'normal_throw' || archetypeId === 'command_grab') return 'throw'
  const guard = (move.guard ?? '').trim()
  if (/^(oh|high|overhead)$/i.test(guard) || /\bOH\b/.test(guard) || /^high\b/i.test(guard)) return 'high'
  if (/^(low|la|sl)$/i.test(guard) || /^low\b/i.test(guard) || guard.toLowerCase() === 'l') return 'low'
  if (archetypeId === 'crouch_sweep' || archetypeId === 'low_poke') return 'low'
  if (archetypeId === 'overhead' || archetypeId === 'dive_kick') return 'high'
  return 'mid'
}

function classifyArchetype(move: MoveData, gameId: GameId): MartialArchetypeId {
  const text = hay(move)
  const n = move.notation.trim()
  const strength = strengthOf(move, gameId)

  if (isThrow(move)) {
    if (move.category === 'throw' && /^(lplk|throw|forward throw|back throw|ab|m\+h|b\+c|6d or 4d)$/i.test(n)) {
      return 'normal_throw'
    }
    if (move.category === 'special' || /623|command|wild throw/i.test(text)) return 'command_grab'
    return move.category === 'throw' ? 'normal_throw' : 'command_grab'
  }
  if (/parry|armor|drive parry|spidey-sense/i.test(`${n} ${move.name}`) || move.notation === 'MPMK') return 'parry_armor'
  if (/heat burst|drive impact|drive rush|overdrive burst/i.test(`${n} ${move.name}`) || n === '2+3' || n === 'DI') {
    return 'heat_drive_burst'
  }
  if (/teleport|warp|demon flip/i.test(text)) return 'teleport_warp'
  if (/install|denjin charge|blood heat|ki charge/i.test(text)) return 'install_stance'
  if (/reversal|counter/i.test(text) && move.category === 'special') return 'counter_reversal'

  const air = isAir(move)
  if (air && /dive|kuenzan|j\.2h|j2h/i.test(text)) return 'dive_kick'
  if (
    /(?:^|[^0-9])623(?:[^0-9]|$)/.test(n) ||
    /shoryu|shoryuken|volcanic viper|ryuenjin|wind hook|ewgf|electric thrusting|dragon punch/i.test(text) ||
    (gameId === 'tekken8' && /df\+2|df\+1/i.test(n) && /upper|hook|rend/i.test(text))
  ) {
    return air ? 'air_special' : 'rising_dp'
  }
  if (air && (move.category === 'special' || move.category === 'unique')) return 'air_special'
  if (
    /^p$/i.test((move.active ?? '').trim()) ||
    /projectile/i.test(move.active ?? '') ||
    /fireball|hadoken|hadou|gun flame|power wave|kamehameha|web shot|hadangeki|cosmic flame|sonic boom|projectile|shot/i.test(
      text,
    )
  ) {
    return 'fireball_projectile'
  }
  if (/tatsumaki|hurricane|tatsu|spinning (kick|bird|flare|hook)/i.test(text)) return 'spinning_kick'
  if (/rekka|flurry|triple strike|fuwa/i.test(text)) return 'rekka_flurry'
  if (
    /burning knuckle|lunge|rush|dash|bandit bringer|fafnir|sliding/i.test(`${n} ${move.name}`) ||
    /(^|[^0-9])66([^0-9]|$)/.test(n)
  ) {
    return move.category === 'normal' && n === '66' ? 'dash_step' : 'lunging_rush'
  }
  if (/charge|sonic boom|guile/i.test(text) && move.category !== 'normal') return 'charge_special'
  if (/ground pound|body splash|dive bomb|slam/i.test(text)) return 'ground_slam'
  if (/overhead|axe kick/i.test(text) || /^6M\b/i.test(n) || /\bOH\b/i.test(move.guard ?? '')) return 'overhead'
  if (
    ANIME_LAUNCHER_GAMES.has(gameId) &&
    !/low/i.test(move.guard ?? '') &&
    (/^2H$/i.test(n) || /^3C$/i.test(n) || /\blauncher\b/i.test(text))
  ) {
    return 'launcher'
  }
  if (/anti-air|uppercut|short uppercut|^6P$/i.test(text) || n === '6P' || n === '4HP' || n === '2HP') {
    return 'anti_air_uppercut'
  }

  if (air) {
    if (strength === 'light') return 'jump_light'
    if (strength === 'heavy') return 'jump_heavy'
    return 'jump_medium'
  }

  const crouch = isCrouch(move, gameId)
  const low = /low/i.test(move.guard ?? '') || /sweep/i.test(text)
  if (/sweep/i.test(text) || (crouch && low && (strength === 'heavy' || /2hk|2d|crouch hk|d\+4/i.test(`${n} ${move.name}`)))) {
    return 'crouch_sweep'
  }
  if (crouch && low) {
    return 'low_poke'
  }
  if (crouch) {
    if (strength === 'light') return 'crouch_light'
    if (strength === 'heavy') return 'crouch_heavy'
    return 'crouch_medium'
  }
  if (low && crouch && (strength === 'heavy' || /sweep/i.test(text))) return 'crouch_sweep'
  if (low && crouch) return 'low_poke'

  if (move.category === 'unique') return strength === 'light' ? 'stand_light' : 'unique_command'
  if (strength === 'light') return 'stand_light'
  if (strength === 'medium') return 'stand_medium'
  if (strength === 'heavy') return 'stand_heavy'
  if (move.category === 'special') return 'unique_command'
  return 'stand_medium'
}

function hitstopFor(archetypeId: MartialArchetypeId, superFinisher: SuperFinisherArchetype | undefined, multiplier: number): number {
  let base = 8
  if (superFinisher) base = 14
  else if (
    archetypeId === 'stand_heavy' ||
    archetypeId === 'crouch_heavy' ||
    archetypeId === 'crouch_sweep' ||
    archetypeId === 'launcher' ||
    archetypeId === 'rising_dp'
  ) {
    base = 11
  } else if (archetypeId === 'stand_light' || archetypeId === 'crouch_light' || archetypeId === 'jump_light' || archetypeId === 'low_poke') {
    base = 6
  }
  return Math.max(1, Math.round(base * multiplier))
}

function juggleFor(archetypeId: MartialArchetypeId, superFinisher: SuperFinisherArchetype | undefined): number {
  if (superFinisher === 'super_rising_launcher') return 1.8
  if (superFinisher) return 1.2
  if (archetypeId === 'launcher' || archetypeId === 'rising_dp' || archetypeId === 'anti_air_uppercut') return 1.45
  if (archetypeId === 'crouch_sweep' || archetypeId === 'ground_slam') return 0.35
  if (archetypeId.startsWith('jump') || archetypeId === 'air_special' || archetypeId === 'dive_kick') return 0.8
  return 0.12
}

export function getMoveVisualSpec(move: MoveData, gameId: GameId): MoveVisualSpec {
  const visualProfile = getVisualProfile(gameId)
  const superFinisherArchetype = isSuperMove(move, gameId) ? classifySuper(move) : undefined
  const archetypeId = classifyArchetype(move, gameId)
  return {
    archetypeId,
    superFinisherArchetype,
    visualProfile,
    hitstopFrames: hitstopFor(archetypeId, superFinisherArchetype, visualProfile.hitstopMultiplier),
    jugglePopHeight: juggleFor(archetypeId, superFinisherArchetype),
    hitzone: classifyHitzone(move, archetypeId),
  }
}

export function formatMoveVisualDebug(spec: MoveVisualSpec): string {
  const finisher = spec.superFinisherArchetype ? ` · ${spec.superFinisherArchetype}` : ''
  return `${spec.archetypeId}${finisher} · ${spec.hitzone} · ${spec.visualProfile.vfxPack}`
}
