import type { GameId } from '../engine/types'
import { youtubeSearchUrl } from './trackTypes'

export interface WikiCredit {
  label: string
  href: string
}

function slug(name: string): string {
  return name.trim().replace(/\s+/g, '_')
}

function wikiName(name: string): string {
  return name.trim().replace(/\s+/g, ' ')
}

export function characterWikiUrl(gameId: GameId, characterName: string): WikiCredit {
  const spaced = wikiName(characterName)
  const under = slug(characterName)
  switch (gameId) {
    case 'sf6':
      return { label: 'SuperCombo', href: `https://wiki.supercombo.gg/w/Street_Fighter_6/${under}` }
    case 'usf4':
      return { label: 'SuperCombo', href: `https://wiki.supercombo.gg/w/Ultra_Street_Fighter_IV/${under}` }
    case 'umvc3':
      return { label: 'SuperCombo', href: `https://wiki.supercombo.gg/w/Ultimate_Marvel_vs_Capcom_3/${under}` }
    case 'mk1':
      return { label: 'SuperCombo', href: `https://wiki.supercombo.gg/w/Mortal_Kombat_1/${under}` }
    case 'strive':
      return { label: 'Dustloop', href: `https://www.dustloop.com/w/GGST/${under}` }
    case 'bbcf':
      return { label: 'Dustloop', href: `https://www.dustloop.com/w/BBCF/${under}` }
    case 'dbfz':
      return { label: 'Dustloop', href: `https://www.dustloop.com/w/DBFZ/${under}` }
    case 'tokon':
      return { label: 'Dustloop', href: `https://www.dustloop.com/w/MTFS/${under}` }
    case 'tekken8':
      return { label: 'Wavu Wiki', href: `https://wavu.wiki/t/${encodeURIComponent(spaced)}` }
    case 'cotw':
      return {
        label: 'Dream Cancel',
        href: `https://dreamcancel.com/wiki/Fatal_Fury:_City_of_the_Wolves/${under}`,
      }
    case 'mbtl':
      return { label: 'Mizuumi', href: `https://mizuumi.wiki/w/Melty_Blood/MBTL/${under}` }
    case '2xko':
      return { label: '2XKO Wiki', href: `https://wiki.play2xko.com/en-us/${under}` }
  }
}

export function gameWikiUrl(gameId: GameId): WikiCredit {
  switch (gameId) {
    case 'sf6':
      return { label: 'SuperCombo SF6', href: 'https://wiki.supercombo.gg/w/Street_Fighter_6' }
    case 'usf4':
      return { label: 'SuperCombo USF4', href: 'https://wiki.supercombo.gg/w/Ultra_Street_Fighter_IV' }
    case 'umvc3':
      return { label: 'SuperCombo UMvC3', href: 'https://wiki.supercombo.gg/w/Ultimate_Marvel_vs_Capcom_3' }
    case 'mk1':
      return { label: 'SuperCombo MK1', href: 'https://wiki.supercombo.gg/w/Mortal_Kombat_1' }
    case 'strive':
      return { label: 'Dustloop GGST', href: 'https://www.dustloop.com/w/GGST' }
    case 'bbcf':
      return { label: 'Dustloop BBCF', href: 'https://www.dustloop.com/w/BBCF' }
    case 'dbfz':
      return { label: 'Dustloop DBFZ', href: 'https://www.dustloop.com/w/DBFZ' }
    case 'tokon':
      return { label: 'Dustloop Tōkon', href: 'https://www.dustloop.com/w/MTFS' }
    case 'tekken8':
      return { label: 'Wavu Wiki T8', href: 'https://wavu.wiki/t/Tekken_8' }
    case 'cotw':
      return { label: 'Dream Cancel CotW', href: 'https://dreamcancel.com/wiki/Fatal_Fury:_City_of_the_Wolves' }
    case 'mbtl':
      return { label: 'Mizuumi MBTL', href: 'https://mizuumi.wiki/w/Melty_Blood/MBTL' }
    case '2xko':
      return { label: '2XKO Wiki', href: 'https://wiki.play2xko.com/en-us/2XKO' }
  }
}

export function moveClipSearchUrl(gameName: string, characterName: string, moveName: string): string {
  return youtubeSearchUrl(`${gameName} ${characterName} ${moveName} combo guide`)
}

export const COMMUNITY_WIKIS: WikiCredit[] = [
  { label: "Infil's Fighting Game Glossary", href: 'https://glossary.infil.net/' },
  { label: 'SuperCombo Wiki', href: 'https://wiki.supercombo.gg/w/Main_Page' },
  { label: 'Dustloop Wiki', href: 'https://www.dustloop.com/w/Main_Page' },
  { label: 'Wavu Wiki', href: 'https://wavu.wiki/t/Main_Page' },
  { label: 'Mizuumi Wiki', href: 'https://mizuumi.wiki/w/Main_Page' },
  { label: 'Dream Cancel Wiki', href: 'https://dreamcancel.com/wiki/Main_Page' },
  { label: '2XKO Wiki', href: 'https://wiki.play2xko.com/en-us/2XKO' },
]
