import { firstFrameNumber, type MoveData } from './frameData'

export type FrameField = 'startup' | 'active' | 'recovery' | 'onHit' | 'onBlock' | 'cancel'

export function explainFrameField(move: MoveData | null, field: FrameField): string {
  if (!move) return 'Pick a move to read its listed frame data.'
  if (field === 'startup') {
    const n = firstFrameNumber(move.startup)
    if (n === null) return 'Startup is how many frames pass before the hitbox appears. Lower is faster.'
    return `Startup ${n}: the hitbox appears on frame ${n}. A ${n}-frame jab beats any move that starts in ${n + 1} frames or slower if both start together.`
  }
  if (field === 'active') {
    return `Active ${move.active ?? '—'}: the frames the hitbox can connect. Longer active windows make meaties and trades more likely.`
  }
  if (field === 'recovery') {
    const n = firstFrameNumber(move.recovery)
    if (n === null) return 'Recovery is how long you cannot act after the active frames. Long recovery is easy to whiff-punish.'
    return `Recovery ${n}: after the active frames you are stuck for about ${n} frames. If this move whiffs, a punish that starts in ${n} frames or less can hit you.`
  }
  if (field === 'onHit') {
    const n = firstFrameNumber(move.onHit)
    if (n === null) return 'On Hit is your frame advantage after the move connects. Positive means you recover first.'
    if (n >= 0) {
      return `On Hit +${n}: you recover ${n} frames before the opponent. A follow-up that starts in ${n} frames or less can link; swapping a ${n}f button for a ${n + 1}f button drops the combo by 1 frame.`
    }
    return `On Hit ${n}: even on hit you recover later. You usually need a cancel, not a link, to continue pressure.`
  }
  if (field === 'onBlock') {
    const n = firstFrameNumber(move.onBlock)
    if (n === null) return 'On Block is frame advantage if the opponent blocks. Negative means they recover first.'
    if (n <= -1) {
      const punish = Math.abs(n)
      return `On Block ${n}: this is unsafe. The opponent recovers ${punish} frames first, so a ${punish}-frame jab or faster can punish. It is their turn.`
    }
    if (n === 0) return 'On Block 0: both players recover together. Neutral resets; neither side is plus.'
    return `On Block +${n}: you recover ${n} frames first, so it is still your turn. You can jab or throw before a slower response.`
  }
  const cancel = move.cancel && move.cancel !== '-' ? move.cancel : 'none listed'
  return `Cancel ${cancel}: listed cancel options. A cancel skips remaining recovery, which is why a blocked special can still be safe if it chains, while an uncancelable ender lives or dies by its On Block number.`
}
