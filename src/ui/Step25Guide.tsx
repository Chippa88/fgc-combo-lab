import { useState } from 'react'
import { COMMUNITY_WIKIS } from '../data/wiki'

interface Props {
  open: boolean
  stealth: boolean
  onClose: () => void
}

const SECTIONS = [
  {
    id: 'turns',
    title: 'Turns, Plus & Minus on Block',
    body: 'If a blocked move is -6, the defender recovers 6 frames first and can jab. If it is +3, the attacker recovers first and still has the turn.',
  },
  {
    id: 'startup',
    title: 'Startup, Active & Recovery',
    body: 'Startup is how soon the hitbox appears. Active is how long it can hit. Recovery is how long you cannot act afterward. A 1-frame slower button can drop a link that needed the faster one.',
  },
  {
    id: 'links',
    title: 'Links vs. Cancels vs. Target Combos',
    body: 'A link waits for recovery, then starts the next move inside leftover hitstun. A cancel skips recovery. A target combo / string is a listed follow-up that only works from that parent move.',
  },
  {
    id: 'footsies',
    title: 'Footsies & Neutral',
    body: 'Footsies is the mid-range dance: poke with a long, relatively safe button, walk just outside their range, and whiff-punish the recovery when they miss.',
  },
  {
    id: 'confirm',
    title: 'Hit Confirming & Safe Pressure',
    body: 'A hit confirm means you wait to see whether the first hit connected before committing to the expensive follow-up. Safe pressure ends on moves that are plus or only slightly minus, or that cancel into something safer.',
  },
]

export function Step25Guide({ open, stealth, onClose }: Props) {
  const [blockAdv, setBlockAdv] = useState(-6)
  if (!open || stealth) return null
  const yours = blockAdv > 0
  return (
    <aside className="step25" data-testid="step25-guide">
      <header>
        <strong>Step 2.5: Lab Basics</strong>
        <button type="button" data-testid="step25-close" onClick={onClose}>
          Close
        </button>
      </header>
      {SECTIONS.map((section) => (
        <section key={section.id} data-testid={`step25-${section.id}`}>
          <h3>{section.title}</h3>
          <p>{section.body}</p>
        </section>
      ))}
      <section data-testid="frame-visualizer">
        <h3>Mini frame-math visualizer</h3>
        <label>
          On Block {blockAdv > 0 ? `+${blockAdv}` : blockAdv}
          <input
            data-testid="block-adv-slider"
            type="range"
            min={-12}
            max={8}
            value={blockAdv}
            onChange={(e) => setBlockAdv(Number(e.target.value))}
          />
        </label>
        <p data-testid="turn-readout">
          {blockAdv < 0
            ? `Defender recovers ${Math.abs(blockAdv)} frames first. A ${Math.abs(blockAdv)}f jab can punish. Their turn.`
            : yours
              ? `Attacker recovers ${blockAdv} frames first. Still your turn.`
              : 'Both recover together. Neutral reset.'}
        </p>
      </section>
      <section data-testid="step25-resources">
        <h3>Community Resources</h3>
        <ul>
          {COMMUNITY_WIKIS.map((wiki) => (
            <li key={wiki.href}>
              <a href={wiki.href} target="_blank" rel="noreferrer">
                {wiki.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  )
}
