import { useState } from 'react'
import type { GameDef, MotionId, TrialDef, TrialStep } from '../engine/types'

interface Props {
  game: GameDef
  trials: TrialDef[]
  onSave: (trial: TrialDef) => void
  onDelete: (id: string) => void
  onPick: (id: string) => void
  activeId: string
}

const MOTIONS: MotionId[] = [
  'none',
  'qcf',
  'qcb',
  'dp',
  'hcf',
  'dd',
  'chargeBack',
  'chargeDown',
  'ewgf',
  'qcf2',
  'ff',
]

export function CustomBuilder({ game, trials, onSave, onDelete, onPick, activeId }: Props) {
  const [name, setName] = useState('My BnB')
  const [steps, setSteps] = useState<TrialStep[]>([
    {
      id: 's1',
      name: 'cr.MK',
      notation: '↓ + MK',
      motion: 'none',
      buttons: [game.buttons[game.buttons.length - 2]?.id ?? game.buttons[0].id],
      stance: 'crouch',
      dirNeed: 'down',
    },
  ])

  const addStep = () => {
    setSteps((prev) => [
      ...prev,
      {
        id: `s${prev.length + 1}`,
        name: 'Special',
        notation: '↓↘→ + P',
        motion: 'qcf',
        buttons: [game.buttons[0].id],
      },
    ])
  }

  const update = (index: number, patch: Partial<TrialStep>) => {
    setSteps((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)))
  }

  return (
    <section className="builder" data-testid="custom-builder">
      <h2>Custom combo builder</h2>
      <label>
        Trial name
        <input value={name} onChange={(e) => setName(e.target.value)} data-testid="custom-name" />
      </label>
      {steps.map((step, i) => (
        <div className="step-edit" key={step.id}>
          <input
            value={step.name}
            onChange={(e) => update(i, { name: e.target.value })}
            placeholder="Move name"
          />
          <input
            value={step.notation}
            onChange={(e) => update(i, { notation: e.target.value })}
            placeholder="Notation"
          />
          <select
            value={step.motion}
            onChange={(e) => update(i, { motion: e.target.value as MotionId })}
          >
            {MOTIONS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={step.buttons[0] ?? ''}
            onChange={(e) => update(i, { buttons: [e.target.value] })}
          >
            {[...game.buttons, ...game.macros].map((b) => (
              <option key={b.id} value={b.id}>
                {b.short}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            placeholder="Charge f"
            value={step.chargeFrames ?? ''}
            onChange={(e) =>
              update(i, {
                chargeFrames: e.target.value ? Number(e.target.value) : undefined,
                chargeDir: step.motion === 'chargeDown' ? 'down' : 'back',
              })
            }
          />
        </div>
      ))}
      <div className="builder-actions">
        <button type="button" onClick={addStep}>
          Add step
        </button>
        <button
          type="button"
          data-testid="custom-save"
          onClick={() =>
            onSave({
              id: `custom-${Date.now()}`,
              name,
              difficulty: 'Medium',
              summary: 'Custom trial',
              steps,
            })
          }
        >
          Save trial
        </button>
      </div>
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
              Delete
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
