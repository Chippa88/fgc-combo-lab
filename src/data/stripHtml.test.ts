import { describe, expect, it } from 'vitest'
import { stripMoveNotesHtml } from './stripHtml'

describe('stripMoveNotesHtml', () => {
  it('turns Wavu plainlist HTML into readable joined notes', () => {
    const raw =
      '<div class="plainlist"> * <div style="display: block; border-width: 0 0 0 0.5em; padding-left: 0.2em; border-style: solid;" class="movedata-icon border-green balcony-break" >Balcony Break</div> * <div style="display: block; border-width: 0 0 0 0.5em; padding-left: 0.2em; border-style: solid;" class="movedata-icon border-purple heat" >Heat Engager </div> * Combo from 2nd CH with 7f delay * Interrupt with i6 from 1st block </div>'
    expect(stripMoveNotesHtml(raw)).toBe(
      'Balcony Break · Heat Engager · Combo from 2nd CH with 7f delay · Interrupt with i6 from 1st block',
    )
  })

  it('strips ul/li/br/p/span tags and HTML entities', () => {
    expect(stripMoveNotesHtml('<ul><li>Jail from 1st attack</li><li>Input can be delayed 9f</li></ul>')).toBe(
      'Jail from 1st attack · Input can be delayed 9f',
    )
    expect(stripMoveNotesHtml('Heat Dash +5<br>Tornado')).toBe('Heat Dash +5 · Tornado')
    expect(stripMoveNotesHtml('<p>Left Right &gt; Black Wing &amp; Axe</p>')).toBe('Left Right > Black Wing & Axe')
    expect(stripMoveNotesHtml('<span class="x">Spike</span>')).toBe('Spike')
  })

  it('returns null for empty plainlists and blank notes', () => {
    expect(stripMoveNotesHtml('<div class="plainlist"> * </div>')).toBeNull()
    expect(stripMoveNotesHtml('')).toBeNull()
    expect(stripMoveNotesHtml(null)).toBeNull()
    expect(stripMoveNotesHtml('Recovers 2f faster on hit or block (t27 r17)')).toBe(
      'Recovers 2f faster on hit or block (t27 r17)',
    )
  })
})
