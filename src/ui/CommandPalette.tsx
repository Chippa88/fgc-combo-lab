import { useMemo, useState } from 'react'
import type { CharacterDef, TrialDef } from '../engine/types'

interface Props {
  open: boolean
  stealth: boolean
  roster: CharacterDef[]
  trials: TrialDef[]
  onClose: () => void
  onPickCharacter: (id: string) => void
  onPickTrial: (id: string, characterId?: string) => void
}

export function CommandPalette({
  open,
  stealth,
  roster,
  trials,
  onClose,
  onPickCharacter,
  onPickTrial,
}: Props) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const chars = useMemo(
    () => roster.filter((c) => !q || c.name.toLowerCase().includes(q)).slice(0, 8),
    [roster, q],
  )
  const rows = useMemo(
    () =>
      trials
        .filter((t) => !q || `${t.name} ${t.characterName ?? ''}`.toLowerCase().includes(q))
        .slice(0, 10),
    [trials, q],
  )
  if (!open) return null
  return (
    <div className="modal-backdrop" data-testid="command-palette" onClick={onClose}>
      <div className="modal-card palette" onClick={(e) => e.stopPropagation()}>
        <header>
          <strong>{stealth ? 'Jump' : 'Quick jump'}</strong>
          <button type="button" onClick={onClose}>
            Esc
          </button>
        </header>
        <input
          autoFocus
          data-testid="command-search"
          value={query}
          placeholder={stealth ? 'Filter' : 'Game › Character › Trial'}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              onClose()
            }
          }}
        />
        <div className="palette-list">
          {chars.map((c, i) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                onPickCharacter(c.id)
                onClose()
              }}
            >
              {stealth ? `Profile ${i + 1}` : c.name}
            </button>
          ))}
          {rows.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                onPickTrial(t.id, t.characterId)
                onClose()
              }}
            >
              {stealth ? 'Script' : t.characterName ? `${t.characterName}: ${t.name}` : t.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
