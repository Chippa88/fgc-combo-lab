import { describe, expect, it } from 'vitest'
import { appBaseHref, publicAssetUrl } from './publicUrl'

describe('publicAssetUrl', () => {
  it('prefixes public files with the Vite base path', () => {
    expect(publicAssetUrl('data/sf6/roster.json', '/fgc-combo-lab/')).toBe(
      '/fgc-combo-lab/data/sf6/roster.json',
    )
    expect(publicAssetUrl('/data/coverage.json', '/fgc-combo-lab/')).toBe(
      '/fgc-combo-lab/data/coverage.json',
    )
  })

  it('keeps root deploys on a single leading slash', () => {
    expect(publicAssetUrl('data/coverage.json', '/')).toBe('/data/coverage.json')
  })

  it('resolves relative bases without dropping the asset path', () => {
    expect(publicAssetUrl('data/tokon/roster.json', './')).toBe('./data/tokon/roster.json')
  })
})

describe('appBaseHref', () => {
  it('keeps GitHub Pages share links under the repository subpath', () => {
    expect(appBaseHref('https://chippa88.github.io', '/fgc-combo-lab/', '/fgc-combo-lab/')).toBe(
      'https://chippa88.github.io/fgc-combo-lab/',
    )
  })

  it('falls back to the current directory when the page is opened without a trailing slash', () => {
    expect(appBaseHref('https://chippa88.github.io', '/fgc-combo-lab', './')).toBe(
      'https://chippa88.github.io/fgc-combo-lab/',
    )
  })
})
