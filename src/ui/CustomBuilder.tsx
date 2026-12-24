import { useMemo, useState } from 'react'
import { comboShareUrl, parseComboNotation, trialFromNotation } from '../data/comboShare'
import type { GameDef, GameId, TrialDef } from '../engine/types'

interface Props {
  game: GameDef
  gameId: GameId
  characterId: string
  trials: TrialDef[]
  stealth: boolean
  onSave: (trial: TrialDef, meta: { notation: string; isPublic: boolean }) => void
  onDelete: (id: string) => void
  onPick: (id: string) => void
  activeId: string
}

export function CustomBuilder({
  game,
  gameId,
  characterId,
  trials,
  stealth,
  onSave,
  onDelete,
  onPick,
  activeId,
}: Props) {
  const [name, setName] = useState('My BnB')
  const [notation, setNotation] = useState('2MK > DR > 5HP > 236MK')
  const [isPublic, setIsPublic] = useState(false)
  const [copied, setCopied] = useState(false)
  const preview = useMemo(() => parseComboNotation(game, notation), [game, notation])

  return (
    <section className="builder" data-testid="custom-builder">
      <h2>{stealth ? 'User script' : 'Custom Combo Builder'}</h2>
      <label>
        {stealth ? 'Name' : 'Trial name'}
        <input value={name} onChange={(e) => setName(e.target.value)} data-testid="custom-name" />
      </label>
      <label>
        {stealth ? 'Sequence' : 'Numpad notation'}
        <textarea
          data-testid="custom-notation"
          value={notation}
          onChange={(e) => setNotation(e.target.value)}
          placeholder="2MK > DR > 5HP > 236MK"
        />
      </label>
      <ol className="combo-preview" data-testid="custom-preview">
        {preview.map((step) => (
          <li key={step.id}>
            {step.notation}
            {step.motion !== 'none' ? ` · ${step.motion}` : ''}
          </li>
        ))}
      </ol>
      <label className="check-row">
        <input
          type="checkbox"
          data-testid="custom-public"
          checked={isPublic}
          onChange={(e) => setIsPublic(e.target.checked)}
        />
        {stealth ? 'Visible on card' : 'Public on profile'}
      </label>
      <div className="builder-actions">
        <button
          type="button"
          data-testid="custom-save"
          onClick={() => {
            const trial = trialFromNotation(game, name, notation, {
              gameId,
              characterId,
            })
            onSave(trial, { notation, isPublic })
          }}
        >
          {stealth ? 'Save' : 'Save trial'}
        </button>
        <button
          type="button"
          data-testid="custom-share"
          onClick={async () => {
            const url = comboShareUrl({ gameId, characterId, name, notation })
            await navigator.clipboard.writeText(url)
            setCopied(true)
            window.setTimeout(() => setCopied(false), 1200)
          }}
        >
          {stealth ? 'Copy link' : 'Copy shareable link'}
        </button>
      </div>
      {copied && <p className="hint">{stealth ? 'Copied' : 'Share link copied.'}</p>}
      <ul className="custom-list">
        {trials.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              className={t.id === activeId ? 'on' : ''}
              onClick={() => onPick(t.id)}
            >
              {t.name}
            </button>
            <button type="button" onClick={() => onDelete(t.id)}>
              {stealth ? 'Drop' : 'Delete'}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
