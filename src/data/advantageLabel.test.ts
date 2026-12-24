import { describe, expect, it } from 'vitest'
import { advantagePillLabel, formatAdvantageValue } from './advantageLabel'

describe('frame meter advantage pill labels', () => {
  it('labels negative On Hit and On Block values for FGC players', () => {
    expect(advantagePillLabel('hit', '-2')).toBe('On Hit -2')
    expect(advantagePillLabel('block', '-6')).toBe('On Block -6')
  })

  it('keeps a plus sign on positive frame advantage', () => {
    expect(formatAdvantageValue('+4')).toBe('+4')
    expect(formatAdvantageValue('4')).toBe('+4')
    expect(advantagePillLabel('hit', '+4')).toBe('On Hit +4')
    expect(advantagePillLabel('block', '+1')).toBe('On Block +1')
  })

  it('preserves non-numeric wiki text such as KD and Launch', () => {
    expect(advantagePillLabel('hit', 'KD')).toBe('On Hit KD')
    expect(advantagePillLabel('hit', 'KD +20')).toBe('On Hit KD +20')
    expect(advantagePillLabel('hit', 'Launch')).toBe('On Hit Launch')
    expect(advantagePillLabel('block', '—')).toBe('On Block —')
  })

  it('uses Hit / Block wording in stealth mode', () => {
    expect(advantagePillLabel('hit', '-2', true)).toBe('Hit -2')
    expect(advantagePillLabel('block', '-6', true)).toBe('Block -6')
  })
})
