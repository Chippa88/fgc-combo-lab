import { useMemo, useState } from 'react'
import type { CharacterDef } from '../engine/types'

interface Props {
  roster: CharacterDef[]
  activeId: string
  stealth: boolean
  onPick: (id: string) => void
}

export function CharacterPicker({ roster, activeId, stealth, onPick }: Props) {
  const [query, setQuery] = useState('')
  const letters = useMemo(() => {
    const set = new Set(roster.map((c) => c.name[0]?.toUpperCase() ?? '#'))
    return [...set].sort()
  }, [roster])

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
      <div className="jump" data-testid="character-jump">
        {letters.map((letter) => (
          <button
            key={letter}
            type="button"
            onClick={() => {
              const hit = roster.find((c) => c.name.toUpperCase().startsWith(letter))
              if (hit) onPick(hit.id)
            }}
          >
            {letter}
          </button>
        ))}
      </div>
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
