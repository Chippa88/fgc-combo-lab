export type GraphicsPreset = 'lite' | 'standard' | 'enhanced'

export interface GraphicsSettings {
  preset: GraphicsPreset
}

export interface ComfortSettings {
  skipIntro: boolean
  reducedMotion: boolean
  mute: boolean
}

export const DEFAULT_GRAPHICS: GraphicsSettings = {
  preset: 'standard',
}

export const DEFAULT_COMFORT: ComfortSettings = {
  skipIntro: false,
  reducedMotion: false,
  mute: false,
}

export const GRAPHICS_PRESETS: { id: GraphicsPreset; label: string; stealth: string }[] = [
  { id: 'lite', label: 'Lite', stealth: 'Low raster' },
  { id: 'standard', label: 'Standard', stealth: 'Mid raster' },
  { id: 'enhanced', label: 'Enhanced', stealth: 'High raster' },
]

const GRAPHICS_KEY = 'combo-lab-graphics-v1'
const COMFORT_KEY = 'combo-lab-comfort-v1'

export function loadGraphics(storage: Pick<Storage, 'getItem'> = localStorage): GraphicsSettings {
  try {
    const raw = storage.getItem(GRAPHICS_KEY)
    if (!raw) return { ...DEFAULT_GRAPHICS }
    const parsed = JSON.parse(raw) as Partial<GraphicsSettings>
    return {
      preset: GRAPHICS_PRESETS.some((item) => item.id === parsed.preset)
        ? parsed.preset!
        : DEFAULT_GRAPHICS.preset,
    }
  } catch {
    return { ...DEFAULT_GRAPHICS }
  }
}

export function saveGraphics(
  settings: GraphicsSettings,
  storage: Pick<Storage, 'setItem'> = localStorage,
) {
  storage.setItem(GRAPHICS_KEY, JSON.stringify(settings))
}

export function loadComfort(storage: Pick<Storage, 'getItem'> = localStorage): ComfortSettings {
  try {
    const raw = storage.getItem(COMFORT_KEY)
    if (!raw) return { ...DEFAULT_COMFORT }
    const parsed = JSON.parse(raw) as Partial<ComfortSettings>
    return {
      skipIntro: Boolean(parsed.skipIntro),
      reducedMotion: Boolean(parsed.reducedMotion),
      mute: Boolean(parsed.mute),
    }
  } catch {
    return { ...DEFAULT_COMFORT }
  }
}

export function saveComfort(
  settings: ComfortSettings,
  storage: Pick<Storage, 'setItem'> = localStorage,
) {
  storage.setItem(COMFORT_KEY, JSON.stringify(settings))
}

export interface StageRaster {
  backingW: number
  backingH: number
  drawScale: number
}

function cappedRaster(
  cssW: number,
  cssH: number,
  devicePixelRatio: number,
  dprCap: number,
  maxW: number,
  maxH: number,
): StageRaster {
  const dpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1
  let scale = Math.min(dprCap, dpr)
  if (cssW * scale > maxW) scale = Math.min(scale, maxW / Math.max(1, cssW))
  if (cssH * scale > maxH) scale = Math.min(scale, maxH / Math.max(1, cssH))
  scale = Math.max(0.01, scale)
  return {
    backingW: Math.max(1, Math.floor(cssW * scale)),
    backingH: Math.max(1, Math.floor(cssH * scale)),
    drawScale: scale,
  }
}

/** Stage backing-store only. HUD stays at CSS/display resolution. */
export function stageRasterForPreset(
  preset: GraphicsPreset,
  cssW: number,
  cssH: number,
  devicePixelRatio: number,
): StageRaster {
  if (preset === 'lite') return cappedRaster(cssW, cssH, devicePixelRatio, 1, 960, 540)
  if (preset === 'enhanced') return cappedRaster(cssW, cssH, devicePixelRatio, 2, 1920, 1080)
  return cappedRaster(cssW, cssH, devicePixelRatio, 1.5, 1280, 720)
}
