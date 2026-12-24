import { useState } from 'react'
import type { CharacterDef } from '../engine/types'

interface Props {
  roster: CharacterDef[]
  activeId: string
  stealth: boolean
  onPick: (id: string) => void
}

export function CharacterPicker({ roster, activeId, stealth, onPick }: Props) {
  const [query, setQuery] = useState('')
  const filtered = roster.filter((c) =>
    c.name.toLowerCase().includes(query.trim().toLowerCase()),
  )

  return (
    <div className="char-picker" data-testid="character-picker">
      <input
        data-testid="character-search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={stealth ? 'Filter profiles' : 'Search characters'}
      />
      <div className="list" data-testid="character-list">
        {filtered.map((c, i) => (
          <button
            key={c.id}
            type="button"
            data-testid={`character-${c.id}`}
            className={activeId === c.id ? 'on' : ''}
            onClick={() => onPick(c.id)}
          >
            {stealth ? `Profile ${i + 1}` : c.name}
          </button>
        ))}
      </div>
    </div>
  )
}
