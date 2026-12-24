import type { KudosRecord } from '../storage/community'
import { KUDOS_CATALOG } from '../storage/community'

interface Props {
  stealth: boolean
  open: boolean
  rows: KudosRecord[]
  onClose: () => void
  onHide: (id: string) => void
  onMute: (senderId: string) => void
}

export function KudosInbox({ stealth, open, rows, onClose, onHide, onMute }: Props) {
  if (!open) return null
  return (
    <aside className="kudos-inbox" data-testid="kudos-inbox">
      <header>
        <strong>{stealth ? 'Private notes' : 'Private Inbox'}</strong>
        <button type="button" data-testid="kudos-inbox-close" onClick={onClose}>
          Close
        </button>
      </header>
      {rows.length === 0 && <p className="hint">{stealth ? 'No notes' : 'No private notes yet.'}</p>}
      <ul>
        {rows.map((row) => {
          const badge = KUDOS_CATALOG.find((b) => b.id === row.badgeType)
          return (
            <li key={row.id} data-testid={`inbox-${row.id}`}>
              <b>{stealth ? badge?.stealth : badge?.label}</b>
              <span>{row.senderHandle}</span>
              {row.privateNote && <p data-testid={`inbox-note-${row.id}`}>{row.privateNote}</p>}
              <div className="builder-actions">
                <button type="button" data-testid={`hide-note-${row.id}`} onClick={() => onHide(row.id)}>
                  {stealth ? 'Hide' : 'Hide Note'}
                </button>
                <button type="button" data-testid={`mute-sender-${row.id}`} onClick={() => onMute(row.senderId)}>
                  {stealth ? 'Mute' : 'Mute Sender'}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
