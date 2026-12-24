import { dash, type MoveData } from '../data/frameData'

interface Props {
  move: MoveData | null
  stealth: boolean
}

export function AttackStrip({ move, stealth }: Props) {
  const cells: { label: string; stealth: string; value: string; test: string }[] = [
    { label: 'Move', stealth: 'Action', value: move?.name ?? '—', test: 'strip-name' },
    { label: 'Notation', stealth: 'Input', value: move?.notation || '—', test: 'strip-notation' },
    { label: 'Guard', stealth: 'Level', value: dash(move?.guard), test: 'strip-guard' },
    { label: 'Startup', stealth: 'S', value: dash(move?.startup), test: 'strip-startup' },
    { label: 'Active', stealth: 'A', value: dash(move?.active), test: 'strip-active' },
    { label: 'Recovery', stealth: 'R', value: dash(move?.recovery), test: 'strip-recovery' },
    { label: 'On Hit', stealth: 'Hit', value: dash(move?.onHit), test: 'strip-onhit' },
    { label: 'On Block', stealth: 'Block', value: dash(move?.onBlock), test: 'strip-onblock' },
    { label: 'Damage', stealth: 'Value', value: dash(move?.damage), test: 'strip-damage' },
    { label: 'Cancel', stealth: 'Follow', value: dash(move?.cancel), test: 'strip-cancel' },
  ]

  return (
    <section className="attack-strip" data-testid="attack-strip">
      {cells.map((cell) => (
        <div key={cell.test}>
          <span>{stealth ? cell.stealth : cell.label}</span>
          <b data-testid={cell.test}>{cell.value}</b>
        </div>
      ))}
    </section>
  )
}
