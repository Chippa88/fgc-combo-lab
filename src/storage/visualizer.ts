export type VisualizerLayout = 'leverless' | 'stick' | 'pad' | 'keyboard' | 'mini' | 'hidden'
export type VisualizerScale = 's' | 'm' | 'l'
export type VisualizerOpacity = 60 | 85 | 100
export type VisualizerPlacement = 'stage' | 'dock'

export interface VisualizerSettings {
  layout: VisualizerLayout
  scale: VisualizerScale
  opacity: VisualizerOpacity
  showMacros: boolean
  placement: VisualizerPlacement
}

export const DEFAULT_VISUALIZER: VisualizerSettings = {
  layout: 'leverless',
  scale: 'm',
  opacity: 85,
  showMacros: false,
  placement: 'stage',
}

const KEY = 'combo-lab-visualizer-v1'

export const VISUALIZER_LAYOUTS: { id: VisualizerLayout; label: string; stealth: string }[] = [
  { id: 'leverless', label: 'Leverless', stealth: 'Flat' },
  { id: 'stick', label: 'Arcade Stick', stealth: 'Stick' },
  { id: 'pad', label: 'Gamepad', stealth: 'Pad' },
  { id: 'keyboard', label: 'Keyboard', stealth: 'Keys' },
  { id: 'mini', label: 'Mini', stealth: 'Mini' },
  { id: 'hidden', label: 'Hidden', stealth: 'Off' },
]

export function loadVisualizer(): VisualizerSettings {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...DEFAULT_VISUALIZER }
    const parsed = JSON.parse(raw) as Partial<VisualizerSettings>
    return {
      layout: VISUALIZER_LAYOUTS.some((item) => item.id === parsed.layout) ? parsed.layout! : DEFAULT_VISUALIZER.layout,
      scale: parsed.scale === 's' || parsed.scale === 'l' || parsed.scale === 'm' ? parsed.scale : DEFAULT_VISUALIZER.scale,
      opacity: parsed.opacity === 60 || parsed.opacity === 100 || parsed.opacity === 85 ? parsed.opacity : DEFAULT_VISUALIZER.opacity,
      showMacros: parsed.showMacros === true,
      placement: parsed.placement === 'dock' ? 'dock' : 'stage',
    }
  } catch {
    return { ...DEFAULT_VISUALIZER }
  }
}

export function saveVisualizer(settings: VisualizerSettings) {
  localStorage.setItem(KEY, JSON.stringify(settings))
}

export function keycapLabel(code: string | undefined): string {
  if (!code) return '—'
  if (code.startsWith('Key')) return code.slice(3)
  if (code.startsWith('Digit')) return code.slice(5)
  if (code.startsWith('Numpad')) return code.slice(6)
  if (code === 'Space') return 'Spc'
  if (code.startsWith('Arrow')) return code.slice(5)
  return code.replace(/(Left|Right)$/, '')
}
