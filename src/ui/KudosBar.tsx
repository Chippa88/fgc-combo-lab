import { useState } from 'react'
import { KUDOS_CATALOG, type KudosBadgeId } from '../storage/community'

interface Props {
  stealth: boolean
  counts: Partial<Record<KudosBadgeId, number>>
  canSend: boolean
  onSend: (badge: KudosBadgeId, note: string) => void
}

export function KudosBar({ stealth, counts, canSend, onSend }: Props) {
  const [note, setNote] = useState('')
  const [picked, setPicked] = useState<KudosBadgeId>('ggs')
  return (
    <div className="kudos-bar" data-testid="kudos-bar">
      <div className="kudos-counts">
        {KUDOS_CATALOG.map((badge) => (
          <span
            key={badge.id}
            className={`kudos-badge kudos-${badge.id}`}
            data-testid={`kudos-count-${badge.id}`}
            title={stealth ? badge.stealth : badge.label}
          >
            <b>{badge.glyph}</b>
            <em>{counts[badge.id] ?? 0}</em>
            {!stealth && <small>{badge.label}</small>}
          </span>
        ))}
      </div>
      {canSend && (
        <div className="kudos-send">
          <select
            data-testid="kudos-pick"
            value={picked}
            onChange={(e) => setPicked(e.target.value as KudosBadgeId)}
          >
            {KUDOS_CATALOG.map((badge) => (
              <option key={badge.id} value={badge.id}>
                {stealth ? badge.stealth : badge.label}
              </option>
            ))}
          </select>
          <input
            data-testid="kudos-note"
            maxLength={240}
            value={note}
            placeholder={stealth ? 'Private note' : 'Optional private coaching note'}
            onChange={(e) => setNote(e.target.value.slice(0, 240))}
          />
          <button
            type="button"
            data-testid="kudos-send"
            onClick={() => {
              onSend(picked, note)
              setNote('')
            }}
          >
            {stealth ? 'Send mark' : 'Send badge'}
          </button>
        </div>
      )}
    </div>
  )
}
