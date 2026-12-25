export type VisualizerLayout = 'hitbox' | 'wasd' | 'fightstick' | 'pad'

export interface VisualizerSettings {
  layout: VisualizerLayout
}

export const DEFAULT_VISUALIZER: VisualizerSettings = {
  layout: 'hitbox',
}

const KEY = 'combo-lab-visualizer-v1'

export const VISUALIZER_LAYOUTS: { id: VisualizerLayout; label: string; stealth: string }[] = [
  { id: 'hitbox', label: 'Hitbox', stealth: 'Flat' },
  { id: 'wasd', label: 'WASD', stealth: 'Keys' },
  { id: 'fightstick', label: 'Fightstick', stealth: 'Stick' },
  { id: 'pad', label: 'Pad', stealth: 'Pad' },
]

export function loadVisualizer(storage: Pick<Storage, 'getItem'> = localStorage): VisualizerSettings {
  try {
    const raw = storage.getItem(KEY)
    if (!raw) return { ...DEFAULT_VISUALIZER }
    const parsed = JSON.parse(raw) as Partial<VisualizerSettings>
    return {
      layout: VISUALIZER_LAYOUTS.some((item) => item.id === parsed.layout)
        ? parsed.layout!
        : DEFAULT_VISUALIZER.layout,
    }
  } catch {
    return { ...DEFAULT_VISUALIZER }
  }
}

export function saveVisualizer(
  settings: VisualizerSettings,
  storage: Pick<Storage, 'setItem'> = localStorage,
) {
  storage.setItem(KEY, JSON.stringify(settings))
}
