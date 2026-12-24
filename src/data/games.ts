import type { CharacterDef, GameDef, GameId, TrialDef, TrialStep } from '../engine/types'
import { TWOXKO_GAME, TWOXKO_ROSTER } from './twoxko'

function step(
  id: string,
  name: string,
  notation: string,
  partial: Partial<TrialStep> & Pick<TrialStep, 'buttons'>,
): TrialStep {
  return {
    id,
    name,
    notation,
    motion: 'none',
    ...partial,
  }
}

function trial(
  id: string,
  name: string,
  difficulty: TrialDef['difficulty'],
  summary: string,
  steps: TrialStep[],
  streakGoal?: number,
): TrialDef {
  return { id, name, difficulty, summary, steps, streakGoal }
}

export const GAMES: GameDef[] = [
  {
    id: 'sf6',
    name: 'Street Fighter 6',
    shortName: 'SF6',
    buttons: [
      { id: 'LP', label: 'Light Punch', short: 'LP', color: '#f2c14e' },
      { id: 'MP', label: 'Medium Punch', short: 'MP', color: '#f08a24' },
      { id: 'HP', label: 'Heavy Punch', short: 'HP', color: '#e23d3d' },
      { id: 'LK', label: 'Light Kick', short: 'LK', color: '#7dce6a' },
      { id: 'MK', label: 'Medium Kick', short: 'MK', color: '#3aa0e8' },
      { id: 'HK', label: 'Heavy Kick', short: 'HK', color: '#7b6cff' },
    ],
    macros: [
      { id: 'DI', label: 'Drive Impact', short: 'DI', color: '#ff5d8f', chord: ['HP', 'HK'] },
      { id: 'PARRY', label: 'Parry', short: 'PAR', color: '#5ad0c8', chord: ['MP', 'MK'] },
      { id: 'THROW', label: 'Throw', short: 'TH', color: '#d7c27a', chord: ['LP', 'LK'] },
      { id: 'ODK', label: 'OD Kicks', short: 'ODK', color: '#9ad0ff', chord: ['LK', 'MK'] },
    ],
  },
  {
    id: 'tekken8',
    name: 'Tekken 8',
    shortName: 'T8',
    buttons: [
      { id: '1', label: 'Left Punch', short: '1', color: '#f2c14e' },
      { id: '2', label: 'Right Punch', short: '2', color: '#e23d3d' },
      { id: '3', label: 'Left Kick', short: '3', color: '#3aa0e8' },
      { id: '4', label: 'Right Kick', short: '4', color: '#7b6cff' },
    ],
    macros: [
      { id: 'HEAT', label: 'Heat', short: 'HT', color: '#ff7a3d' },
      { id: '12', label: '1+2', short: '1+2', color: '#f0b35a', chord: ['1', '2'] },
      { id: '34', label: '3+4', short: '3+4', color: '#6ec0ff', chord: ['3', '4'] },
    ],
  },
  {
    id: 'strive',
    name: 'Guilty Gear Strive',
    shortName: 'GGST',
    buttons: [
      { id: 'P', label: 'Punch', short: 'P', color: '#f2c14e' },
      { id: 'K', label: 'Kick', short: 'K', color: '#3aa0e8' },
      { id: 'S', label: 'Slash', short: 'S', color: '#e23d3d' },
      { id: 'H', label: 'Heavy Slash', short: 'H', color: '#7b6cff' },
      { id: 'D', label: 'Dust', short: 'D', color: '#7dce6a' },
    ],
    macros: [{ id: 'DASH', label: 'Dash', short: 'DASH', color: '#5ad0c8' }],
  },
  {
    id: 'cotw',
    name: 'Fatal Fury: City of the Wolves',
    shortName: 'COTW',
    buttons: [
      { id: 'LP', label: 'Light Punch', short: 'LP', color: '#f2c14e' },
      { id: 'HP', label: 'Heavy Punch', short: 'HP', color: '#e23d3d' },
      { id: 'LK', label: 'Light Kick', short: 'LK', color: '#3aa0e8' },
      { id: 'HK', label: 'Heavy Kick', short: 'HK', color: '#7b6cff' },
    ],
    macros: [
      { id: 'REV', label: 'REV', short: 'REV', color: '#ff7a3d' },
      { id: 'FEINT', label: 'Feint', short: 'FNT', color: '#5ad0c8' },
    ],
  },
  TWOXKO_GAME,
  {
    id: 'bbcf',
    name: 'BlazBlue: Central Fiction',
    shortName: 'BBCF',
    buttons: [
      { id: 'A', label: 'A', short: 'A', color: '#f2c14e' },
      { id: 'B', label: 'B', short: 'B', color: '#f08a24' },
      { id: 'C', label: 'C', short: 'C', color: '#e23d3d' },
      { id: 'D', label: 'D', short: 'D', color: '#7b6cff' },
    ],
    macros: [
      { id: 'OD', label: 'Overdrive', short: 'OD', color: '#ff7a3d', chord: ['A', 'B', 'C', 'D'] },
      { id: 'RC', label: 'Rapid Cancel', short: 'RC', color: '#5ad0c8', chord: ['A', 'B', 'C'] },
    ],
  },
  {
    id: 'mbtl',
    name: 'Melty Blood: Type Lumina',
    shortName: 'MBTL',
    buttons: [
      { id: 'A', label: 'A', short: 'A', color: '#f2c14e' },
      { id: 'B', label: 'B', short: 'B', color: '#f08a24' },
      { id: 'C', label: 'C', short: 'C', color: '#e23d3d' },
      { id: 'D', label: 'D', short: 'D', color: '#7b6cff' },
    ],
    macros: [
      { id: 'SHIELD', label: 'Shield', short: 'SH', color: '#5ad0c8' },
      { id: 'MOON', label: 'Moon Skill', short: 'MS', color: '#9ad0ff', chord: ['B', 'C'] },
      { id: 'RAPID', label: 'Rapid Beat', short: 'RB', color: '#d7c27a' },
    ],
  },
  {
    id: 'dbfz',
    name: 'Dragon Ball FighterZ',
    shortName: 'DBFZ',
    buttons: [
      { id: 'L', label: 'Light', short: 'L', color: '#f2c14e' },
      { id: 'M', label: 'Medium', short: 'M', color: '#f08a24' },
      { id: 'H', label: 'Heavy', short: 'H', color: '#e23d3d' },
      { id: 'S', label: 'Special', short: 'S', color: '#3aa0e8' },
    ],
    macros: [
      { id: 'A1', label: 'Assist 1', short: 'A1', color: '#7dce6a' },
      { id: 'A2', label: 'Assist 2', short: 'A2', color: '#7b6cff' },
      { id: 'SD', label: 'Super Dash', short: 'SD', color: '#5ad0c8' },
      { id: 'VANISH', label: 'Vanish', short: 'VAN', color: '#ff7a3d', chord: ['M', 'H'] },
    ],
  },
  {
    id: 'umvc3',
    name: 'Ultimate Marvel vs. Capcom 3',
    shortName: 'UMVC3',
    buttons: [
      { id: 'L', label: 'Light', short: 'L', color: '#f2c14e' },
      { id: 'M', label: 'Medium', short: 'M', color: '#f08a24' },
      { id: 'H', label: 'Heavy', short: 'H', color: '#e23d3d' },
      { id: 'S', label: 'Special', short: 'S', color: '#3aa0e8' },
    ],
    macros: [
      { id: 'A1', label: 'Assist 1', short: 'A1', color: '#7dce6a' },
      { id: 'A2', label: 'Assist 2', short: 'A2', color: '#7b6cff' },
    ],
  },
  {
    id: 'usf4',
    name: 'Ultra Street Fighter IV',
    shortName: 'USF4',
    buttons: [
      { id: 'LP', label: 'Light Punch', short: 'LP', color: '#f2c14e' },
      { id: 'MP', label: 'Medium Punch', short: 'MP', color: '#f08a24' },
      { id: 'HP', label: 'Heavy Punch', short: 'HP', color: '#e23d3d' },
      { id: 'LK', label: 'Light Kick', short: 'LK', color: '#7dce6a' },
      { id: 'MK', label: 'Medium Kick', short: 'MK', color: '#3aa0e8' },
      { id: 'HK', label: 'Heavy Kick', short: 'HK', color: '#7b6cff' },
    ],
    macros: [
      { id: 'FA', label: 'Focus Attack', short: 'FA', color: '#5ad0c8', chord: ['MP', 'MK'] },
      { id: 'THROW', label: 'Throw', short: 'TH', color: '#d7c27a', chord: ['LP', 'LK'] },
    ],
  },
  {
    id: 'mk1',
    name: 'Mortal Kombat 1',
    shortName: 'MK1',
    buttons: [
      { id: '1', label: 'Front Punch', short: '1', color: '#f2c14e' },
      { id: '2', label: 'Back Punch', short: '2', color: '#e23d3d' },
      { id: '3', label: 'Front Kick', short: '3', color: '#3aa0e8' },
      { id: '4', label: 'Back Kick', short: '4', color: '#7b6cff' },
    ],
    macros: [
      { id: 'BLOCK', label: 'Block', short: 'BL', color: '#5ad0c8' },
      { id: 'KAMEO', label: 'Kameo', short: 'KAM', color: '#ff7a3d' },
      { id: 'STANCE', label: 'Flip Stance', short: 'FS', color: '#9ad0ff' },
      { id: 'THROW', label: 'Throw', short: 'TH', color: '#d7c27a', chord: ['1', '3'] },
    ],
  },
  {
    id: 'tokon',
    name: 'MARVEL Tōkon: Fighting Souls',
    shortName: 'TOKON',
    buttons: [
      { id: 'L', label: 'Light', short: 'L', color: '#f2c14e' },
      { id: 'M', label: 'Medium', short: 'M', color: '#f08a24' },
      { id: 'H', label: 'Heavy', short: 'H', color: '#e23d3d' },
      { id: 'U', label: 'Unique', short: 'U', color: '#7b6cff' },
      { id: 'A', label: 'Assist', short: 'A', color: '#7dce6a' },
      { id: 'S', label: 'Skill', short: 'S', color: '#3aa0e8' },
      { id: 'T', label: 'Tag', short: 'T', color: '#d7c27a' },
    ],
    macros: [
      { id: 'DASH', label: 'Dash', short: 'DASH', color: '#5ad0c8', chord: ['L', 'M'] },
      { id: 'THROW', label: 'Throw', short: 'TH', color: '#ff7a3d', chord: ['M', 'H'] },
    ],
  },
]

export function getGame(id: GameId): GameDef {
  return GAMES.find((g) => g.id === id) ?? GAMES[0]
}

const sf6Chun: CharacterDef = {
  id: 'chun-li',
  name: 'Chun-Li',
  trials: [
    trial('chun-1', 'Crouch confirm', 'Beginner', 'Plant cr.MK and recover cleanly.', [
      step('a', 'cr.MK', '↓ + MK', { buttons: ['MK'], stance: 'crouch', dirNeed: 'down' }),
    ]),
    trial(
      'chun-2',
      'MK Lightning Kicks',
      'Easy',
      'Cancel cr.MK into Medium Hundred Lightning Kicks.',
      [
        step('a', 'cr.MK', '↓ + MK', { buttons: ['MK'], stance: 'crouch', dirNeed: 'down' }),
        step('b', 'Med Hundred Lightning Kicks', '↓↘→ + MK', {
          buttons: ['MK'],
          motion: 'qcf',
        }),
      ],
    ),
    trial(
      'chun-3',
      'Kikoken charge',
      'Medium',
      'Hold back for 50 frames, tap b.MP, then release to Kikoken.',
      [
        step('a', 'b.MP', '← + MP', { buttons: ['MP'], dirNeed: 'back' }),
        step('b', 'Kikoken', '[← 50f] → + P', {
          buttons: ['MP'],
          motion: 'chargeBack',
          chargeDir: 'back',
          chargeFrames: 50,
          windowMax: 120,
        }),
      ],
    ),
    trial(
      'chun-4',
      'Serenity Stream SBK',
      'Hard',
      'Stance into LK, charge down, then Medium Spinning Bird Kick.',
      [
        step('a', 'Serenity Stream', '↓↙← + P', { buttons: ['MP'], motion: 'qcb' }),
        step('b', 'Stance LK', 'LK', { buttons: ['LK'] }),
        step('c', 'Med Spinning Bird Kick', '[↓ 30f] ↑ + MK', {
          buttons: ['MK'],
          motion: 'chargeDown',
          chargeDir: 'down',
          chargeFrames: 30,
          windowMax: 120,
        }),
      ],
    ),
    trial(
      'chun-5',
      'DI Tensho punish',
      'BnB',
      'Drive Impact into b.HP, then Heavy Tensho Kicks.',
      [
        step('a', 'Drive Impact', 'HP + HK', { buttons: ['DI'] }),
        step('b', 'b.HP', '← + HP', { buttons: ['HP'], dirNeed: 'back' }),
        step('c', 'Heavy Tensho Kicks', '↓↓ + HK', { buttons: ['HK'], motion: 'dd' }),
      ],
    ),
  ],
}

const sf6Cammy: CharacterDef = {
  id: 'cammy',
  name: 'Cammy',
  trials: [
    trial('cammy-1', 'Low confirm', 'Beginner', 'cr.MK by itself.', [
      step('a', 'cr.MK', '↓ + MK', { buttons: ['MK'], stance: 'crouch', dirNeed: 'down' }),
    ]),
    trial('cammy-2', 'Arrow cancel', 'Easy', 'cr.MK into Spiral Arrow.', [
      step('a', 'cr.MK', '↓ + MK', { buttons: ['MK'], stance: 'crouch', dirNeed: 'down' }),
      step('b', 'Spiral Arrow', '↓↘→ + K', { buttons: ['MK'], motion: 'qcf' }),
    ]),
    trial('cammy-3', 'Heavy Arrow', 'Medium', 'st.HP into Heavy Spiral Arrow.', [
      step('a', 'st.HP', 'HP', { buttons: ['HP'], stance: 'stand' }),
      step('b', 'Heavy Spiral Arrow', '↓↘→ + HK', { buttons: ['HK'], motion: 'qcf' }),
    ]),
    trial('cammy-4', 'Cannon Spike AA', 'Hard', 'Anti-air DP, then a cancel drill.', [
      step('a', 'Cannon Spike', '→↓↘ + K', { buttons: ['HK'], motion: 'dp' }),
      step('b', 'st.MP', 'MP', { buttons: ['MP'], stance: 'stand' }),
      step('c', 'Cannon Spike', '→↓↘ + MK', { buttons: ['MK'], motion: 'dp' }),
    ]),
    trial('cammy-5', 'MP HP Arrow BnB', 'BnB', 'st.MP → st.HP → Spiral Arrow.', [
      step('a', 'st.MP', 'MP', { buttons: ['MP'], stance: 'stand' }),
      step('b', 'st.HP', 'HP', { buttons: ['HP'], stance: 'stand' }),
      step('c', 'Spiral Arrow', '↓↘→ + K', { buttons: ['HK'], motion: 'qcf' }),
    ]),
  ],
}

const sf6Juri: CharacterDef = {
  id: 'juri',
  name: 'Juri',
  trials: [
    trial('juri-1', 'Low Fuhajin', 'Beginner', 'cr.MK into Fuhajin.', [
      step('a', 'cr.MK', '↓ + MK', { buttons: ['MK'], stance: 'crouch', dirNeed: 'down' }),
      step('b', 'Fuhajin', '↓↙← + K', { buttons: ['MK'], motion: 'qcb' }),
    ]),
    trial('juri-2', 'MP confirm', 'Easy', 'st.MP → cr.MP → Medium Fuhajin.', [
      step('a', 'st.MP', 'MP', { buttons: ['MP'], stance: 'stand' }),
      step('b', 'cr.MP', '↓ + MP', { buttons: ['MP'], stance: 'crouch', dirNeed: 'down' }),
      step('c', 'Med Fuhajin', '↓↙← + MK', { buttons: ['MK'], motion: 'qcb' }),
    ]),
    trial('juri-3', 'Tensenrin cancel', 'Medium', 'Cancel a normal into Tensenrin.', [
      step('a', 'st.HP', 'HP', { buttons: ['HP'], stance: 'stand' }),
      step('b', 'Tensenrin', '→↓↘ + P', { buttons: ['HP'], motion: 'dp' }),
    ]),
    trial('juri-4', 'Drive Rush cancel', 'Hard', 'Normal into Parry Drive Rush, then a kick.', [
      step('a', 'st.MP', 'MP', { buttons: ['MP'], stance: 'stand' }),
      step('b', 'Drive Rush', 'MP + MK', { buttons: ['PARRY'] }),
      step('c', 'st.MK', 'MK', { buttons: ['MK'], stance: 'stand' }),
    ]),
    trial('juri-5', 'Fuhajin BnB', 'BnB', 'cr.MK → Fuhajin → Tensenrin.', [
      step('a', 'cr.MK', '↓ + MK', { buttons: ['MK'], stance: 'crouch', dirNeed: 'down' }),
      step('b', 'Fuhajin', '↓↙← + K', { buttons: ['MK'], motion: 'qcb' }),
      step('c', 'Tensenrin', '→↓↘ + HP', { buttons: ['HP'], motion: 'dp' }),
    ]),
  ],
}

const sf6Ken: CharacterDef = {
  id: 'ken',
  name: 'Ken',
  trials: [
    trial('ken-1', 'Hadouken cancel', 'Beginner', 'cr.MK → Hadouken.', [
      step('a', 'cr.MK', '↓ + MK', { buttons: ['MK'], stance: 'crouch', dirNeed: 'down' }),
      step('b', 'Hadouken', '↓↘→ + P', { buttons: ['MP'], motion: 'qcf' }),
    ]),
    trial('ken-2', 'Shoryuken', 'Easy', 'st.HP → Shoryuken.', [
      step('a', 'st.HP', 'HP', { buttons: ['HP'], stance: 'stand' }),
      step('b', 'Shoryuken', '→↓↘ + P', { buttons: ['HP'], motion: 'dp' }),
    ]),
    trial('ken-3', 'Target combo', 'Medium', 'Target Combo into Tatsumaki.', [
      step('a', 'st.MP', 'MP', { buttons: ['MP'], stance: 'stand' }),
      step('b', 'st.HP', 'HP', { buttons: ['HP'], stance: 'stand' }),
      step('c', 'Tatsumaki', '↓↙← + K', { buttons: ['MK'], motion: 'qcb' }),
    ]),
    trial('ken-4', 'Dragonlash starter', 'Hard', 'Quick DP anti-air into a fireball.', [
      step('a', 'Shoryuken', '→↓↘ + HP', { buttons: ['HP'], motion: 'dp' }),
      step('b', 'Hadouken', '↓↘→ + MP', { buttons: ['MP'], motion: 'qcf' }),
    ]),
    trial('ken-5', 'Shoto BnB', 'BnB', 'cr.MK → Hadouken, then DP.', [
      step('a', 'cr.MK', '↓ + MK', { buttons: ['MK'], stance: 'crouch', dirNeed: 'down' }),
      step('b', 'Hadouken', '↓↘→ + MP', { buttons: ['MP'], motion: 'qcf' }),
      step('c', 'Shoryuken', '→↓↘ + HP', { buttons: ['HP'], motion: 'dp' }),
    ]),
  ],
}

const sf6Ryu: CharacterDef = {
  id: 'ryu',
  name: 'Ryu',
  trials: [
    trial('ryu-1', 'Hadouken cancel', 'Beginner', 'cr.MK → Hadouken.', [
      step('a', 'cr.MK', '↓ + MK', { buttons: ['MK'], stance: 'crouch', dirNeed: 'down' }),
      step('b', 'Hadouken', '↓↘→ + P', { buttons: ['MP'], motion: 'qcf' }),
    ]),
    trial('ryu-2', 'Shoryuken', 'Easy', 'st.HP → Shoryuken.', [
      step('a', 'st.HP', 'HP', { buttons: ['HP'], stance: 'stand' }),
      step('b', 'Shoryuken', '→↓↘ + P', { buttons: ['HP'], motion: 'dp' }),
    ]),
    trial('ryu-3', 'Target combo', 'Medium', 'st.HP → HK Target Combo → Tatsumaki.', [
      step('a', 'st.HP', 'HP', { buttons: ['HP'], stance: 'stand' }),
      step('b', 'st.HK', 'HK', { buttons: ['HK'], stance: 'stand' }),
      step('c', 'Tatsumaki', '↓↙← + K', { buttons: ['HK'], motion: 'qcb' }),
    ]),
    trial('ryu-4', 'Hashogeki link', 'Hard', 'Fireball into a DP punish.', [
      step('a', 'Hadouken', '↓↘→ + HP', { buttons: ['HP'], motion: 'qcf' }),
      step('b', 'Shoryuken', '→↓↘ + HP', { buttons: ['HP'], motion: 'dp' }),
    ]),
    trial('ryu-5', 'Denjin BnB', 'BnB', 'cr.MK → Hadouken → Shoryuken.', [
      step('a', 'cr.MK', '↓ + MK', { buttons: ['MK'], stance: 'crouch', dirNeed: 'down' }),
      step('b', 'Hadouken', '↓↘→ + MP', { buttons: ['MP'], motion: 'qcf' }),
      step('c', 'Shoryuken', '→↓↘ + HP', { buttons: ['HP'], motion: 'dp' }),
    ]),
  ],
}

const t8Lili: CharacterDef = {
  id: 'lili',
  name: 'Lili',
  trials: [
    trial('lili-1', 'Matterhorn string', 'Beginner', 'd+2, 2, 3 string.', [
      step('a', 'd+2', '↓ + 2', { buttons: ['2'], dirNeed: 'down' }),
      step('b', '2', '2', { buttons: ['2'] }),
      step('c', '3', '3', { buttons: ['3'] }),
    ]),
    trial('lili-2', 'Heat Dash', 'Easy', 'f+2, 3 then hold forward for Heat Dash.', [
      step('a', 'f+2', '→ + 2', { buttons: ['2'], dirNeed: 'forward' }),
      step('b', '3', '3', { buttons: ['3'] }),
      step('c', 'Heat Dash', 'hold →', {
        buttons: [],
        kind: 'hold',
        holdDir: 'forward',
        holdFrames: 8,
      }),
    ]),
    trial('lili-3', 'Matterhorn launch', 'Medium', 'd+3+4 starter into a pickup.', [
      step('a', 'Matterhorn', '↓ + 3+4', { buttons: ['3', '4'], dirNeed: 'down' }),
      step('b', 'df+2', '↘ + 2', { buttons: ['2'], dirNeed: 'df' }),
    ]),
    trial('lili-4', 'df+2 BnB', 'Hard', 'Launch and keep the juggle tight.', [
      step('a', 'df+2', '↘ + 2', { buttons: ['2'], dirNeed: 'df' }),
      step('b', 'f+2', '→ + 2', { buttons: ['2'], dirNeed: 'forward' }),
      step('c', '3', '3', { buttons: ['3'] }),
    ]),
    trial('lili-5', 'Heat BnB', 'BnB', 'f+2, 3 Heat Dash into df+2.', [
      step('a', 'f+2', '→ + 2', { buttons: ['2'], dirNeed: 'forward' }),
      step('b', '3', '3', { buttons: ['3'] }),
      step('c', 'Heat Dash', 'hold →', {
        buttons: [],
        kind: 'hold',
        holdDir: 'forward',
        holdFrames: 8,
      }),
      step('d', 'df+2', '↘ + 2', { buttons: ['2'], dirNeed: 'df' }),
    ]),
  ],
}

const t8Reina: CharacterDef = {
  id: 'reina',
  name: 'Reina',
  trials: [
    trial(
      'reina-1',
      'EWGF just-frame',
      'Hard',
      'Electric Wind God Fist: → ★ ↓ ↘+2 on the same frame.',
      [
        step('a', 'Electric Wind God Fist', '→ ★ ↓ ↘ + 2', {
          buttons: ['2'],
          motion: 'ewgf',
          justFrame: true,
        }),
      ],
      10,
    ),
    trial('reina-2', 'Sentai string', 'Beginner', '1, 1, 2 → Sentai.', [
      step('a', '1', '1', { buttons: ['1'] }),
      step('b', '1', '1', { buttons: ['1'] }),
      step('c', '2', '2', { buttons: ['2'] }),
      step('d', 'Sentai', 'Sentai 3', { buttons: ['3'] }),
    ]),
    trial('reina-3', 'ff+2 Sentai', 'Easy', 'ff+2 → Sentai 3.', [
      step('a', 'ff+2', '→→ + 2', { buttons: ['2'], motion: 'ff' }),
      step('b', 'Sentai 3', '3', { buttons: ['3'] }),
    ]),
    trial('reina-4', 'WGF timing', 'Medium', 'Same EWGF motion; just-frame still required.', [
      step('a', 'EWGF', '→ ★ ↓ ↘ + 2', {
        buttons: ['2'],
        motion: 'ewgf',
        justFrame: true,
      }),
      step('b', 'Sentai 3', '3', { buttons: ['3'] }),
    ]),
    trial('reina-5', 'Mishima BnB', 'BnB', 'EWGF into Sentai.', [
      step('a', 'EWGF', '→ ★ ↓ ↘ + 2', {
        buttons: ['2'],
        motion: 'ewgf',
        justFrame: true,
      }),
      step('b', '1', '1', { buttons: ['1'] }),
      step('c', 'Sentai 3', '3', { buttons: ['3'] }),
    ]),
  ],
}

const t8Jun: CharacterDef = {
  id: 'jun',
  name: 'Jun',
  trials: [
    trial('jun-1', 'Can-can', 'Beginner', 'f+3, 3 string.', [
      step('a', 'f+3', '→ + 3', { buttons: ['3'], dirNeed: 'forward' }),
      step('b', '3', '3', { buttons: ['3'] }),
    ]),
    trial('jun-2', 'Izumo', 'Easy', 'df+1 into a follow-up.', [
      step('a', 'df+1', '↘ + 1', { buttons: ['1'], dirNeed: 'df' }),
      step('b', '2', '2', { buttons: ['2'] }),
    ]),
    trial('jun-3', 'Launch', 'Medium', 'df+2 juggle starter.', [
      step('a', 'df+2', '↘ + 2', { buttons: ['2'], dirNeed: 'df' }),
      step('b', 'f+3', '→ + 3', { buttons: ['3'], dirNeed: 'forward' }),
      step('c', '3', '3', { buttons: ['3'] }),
    ]),
    trial('jun-4', 'Genjitsu', 'Hard', '1+2 into a stance kick.', [
      step('a', '1+2', '1+2', { buttons: ['1', '2'] }),
      step('b', '4', '4', { buttons: ['4'] }),
    ]),
    trial('jun-5', 'Kazama BnB', 'BnB', 'df+2 → f+3, 3.', [
      step('a', 'df+2', '↘ + 2', { buttons: ['2'], dirNeed: 'df' }),
      step('b', 'f+3', '→ + 3', { buttons: ['3'], dirNeed: 'forward' }),
      step('c', '3', '3', { buttons: ['3'] }),
    ]),
  ],
}

const t8Kazuya: CharacterDef = {
  id: 'kazuya',
  name: 'Kazuya',
  trials: [
    trial(
      'kaz-1',
      'EWGF drill',
      'Hard',
      'Classic Mishima Electric: → ★ ↓ ↘+2 just-frame.',
      [
        step('a', 'EWGF', '→ ★ ↓ ↘ + 2', {
          buttons: ['2'],
          motion: 'ewgf',
          justFrame: true,
        }),
      ],
      10,
    ),
    trial('kaz-2', '1,1,2', 'Beginner', 'Flash punch string.', [
      step('a', '1', '1', { buttons: ['1'] }),
      step('b', '1', '1', { buttons: ['1'] }),
      step('c', '2', '2', { buttons: ['2'] }),
    ]),
    trial('kaz-3', 'Twin Pistons', 'Easy', 'df+1, 2.', [
      step('a', 'df+1', '↘ + 1', { buttons: ['1'], dirNeed: 'df' }),
      step('b', '2', '2', { buttons: ['2'] }),
    ]),
    trial('kaz-4', 'EWGF juggle', 'Medium', 'Electric into a pickup.', [
      step('a', 'EWGF', '→ ★ ↓ ↘ + 2', {
        buttons: ['2'],
        motion: 'ewgf',
        justFrame: true,
      }),
      step('b', 'df+1', '↘ + 1', { buttons: ['1'], dirNeed: 'df' }),
      step('c', '2', '2', { buttons: ['2'] }),
    ]),
    trial('kaz-5', 'Mishima BnB', 'BnB', 'EWGF → df+1, 2 → 3,1,4.', [
      step('a', 'EWGF', '→ ★ ↓ ↘ + 2', {
        buttons: ['2'],
        motion: 'ewgf',
        justFrame: true,
      }),
      step('b', 'df+1', '↘ + 1', { buttons: ['1'], dirNeed: 'df' }),
      step('c', '2', '2', { buttons: ['2'] }),
      step('d', '3', '3', { buttons: ['3'] }),
    ]),
  ],
}

const ggSol: CharacterDef = {
  id: 'sol',
  name: 'Sol Badguy',
  trials: [
    trial('sol-1', 'Gatling start', 'Beginner', 'c.S → f.S.', [
      step('a', 'c.S', 'S', { buttons: ['S'], stance: 'stand' }),
      step('b', 'f.S', '→ + S', { buttons: ['S'], dirNeed: 'forward' }),
    ]),
    trial('sol-2', 'Bandit Revolver', 'Easy', 'c.S → f.S → 5H → Bandit Revolver.', [
      step('a', 'c.S', 'S', { buttons: ['S'], stance: 'stand' }),
      step('b', 'f.S', '→ + S', { buttons: ['S'], dirNeed: 'forward' }),
      step('c', '5H', 'H', { buttons: ['H'], stance: 'stand' }),
      step('d', 'Bandit Revolver', '↓↘→ + K', { buttons: ['K'], motion: 'qcf' }),
    ]),
    trial('sol-3', 'Volcanic Viper', 'Medium', 'Anti-air DP.', [
      step('a', 'Volcanic Viper', '→↓↘ + S', { buttons: ['S'], motion: 'dp' }),
    ]),
    trial('sol-4', 'Gun Flame route', 'Hard', '2K → 2D → Gun Flame.', [
      step('a', '2K', '↓ + K', { buttons: ['K'], stance: 'crouch', dirNeed: 'down' }),
      step('b', '2D', '↓ + D', { buttons: ['D'], stance: 'crouch', dirNeed: 'down' }),
      step('c', 'Gun Flame', '↓↘→ + P', { buttons: ['P'], motion: 'qcf' }),
    ]),
    trial('sol-5', 'Sol BnB', 'BnB', 'c.S → 5H → Bandit Revolver.', [
      step('a', 'c.S', 'S', { buttons: ['S'], stance: 'stand' }),
      step('b', '5H', 'H', { buttons: ['H'], stance: 'stand' }),
      step('c', 'Bandit Revolver', '↓↘→ + K', { buttons: ['K'], motion: 'qcf' }),
    ]),
  ],
}

const ggKy: CharacterDef = {
  id: 'ky',
  name: 'Ky Kiske',
  trials: [
    trial('ky-1', 'Stun Dipper', 'Beginner', 'Low slide special.', [
      step('a', 'Stun Dipper', '↓↘→ + K', { buttons: ['K'], motion: 'qcf' }),
    ]),
    trial('ky-2', 'Dire Eclat', 'Easy', 'c.S → 2S → 5H → Dire Eclat.', [
      step('a', 'c.S', 'S', { buttons: ['S'], stance: 'stand' }),
      step('b', '2S', '↓ + S', { buttons: ['S'], stance: 'crouch', dirNeed: 'down' }),
      step('c', '5H', 'H', { buttons: ['H'], stance: 'stand' }),
      step('d', 'Dire Eclat', '↓↘→ + S', { buttons: ['S'], motion: 'qcf' }),
    ]),
    trial('ky-3', 'Vapor Thrust', 'Medium', 'Anti-air DP.', [
      step('a', 'Vapor Thrust', '→↓↘ + S', { buttons: ['S'], motion: 'dp' }),
    ]),
    trial('ky-4', 'Foudre Arc', 'Hard', 'c.S into an overhead special.', [
      step('a', 'c.S', 'S', { buttons: ['S'], stance: 'stand' }),
      step('b', 'Foudre Arc', '↓↙← + K', { buttons: ['K'], motion: 'qcb' }),
    ]),
    trial('ky-5', 'Ky BnB', 'BnB', 'c.S → 5H → Stun Dipper.', [
      step('a', 'c.S', 'S', { buttons: ['S'], stance: 'stand' }),
      step('b', '5H', 'H', { buttons: ['H'], stance: 'stand' }),
      step('c', 'Stun Dipper', '↓↘→ + K', { buttons: ['K'], motion: 'qcf' }),
    ]),
  ],
}

const ggBridget: CharacterDef = {
  id: 'bridget',
  name: 'Bridget',
  trials: [
    trial('bri-1', 'Gatling', 'Beginner', 'c.S → f.S.', [
      step('a', 'c.S', 'S', { buttons: ['S'], stance: 'stand' }),
      step('b', 'f.S', '→ + S', { buttons: ['S'], dirNeed: 'forward' }),
    ]),
    trial('bri-2', 'Stop and Dash', 'Easy', 'Cancel into a quarter-circle special.', [
      step('a', 'c.S', 'S', { buttons: ['S'], stance: 'stand' }),
      step('b', 'Stop and Dash', '↓↘→ + K', { buttons: ['K'], motion: 'qcf' }),
    ]),
    trial('bri-3', 'Starship', 'Medium', 'Yo-yo set into a slash.', [
      step('a', 'Starship', '↓↘→ + P', { buttons: ['P'], motion: 'qcf' }),
      step('b', 'c.S', 'S', { buttons: ['S'], stance: 'stand' }),
    ]),
    trial('bri-4', 'Kick start', 'Hard', '2K → 2D → special.', [
      step('a', '2K', '↓ + K', { buttons: ['K'], dirNeed: 'down' }),
      step('b', '2D', '↓ + D', { buttons: ['D'], dirNeed: 'down' }),
      step('c', 'Stop and Dash', '↓↘→ + H', { buttons: ['H'], motion: 'qcf' }),
    ]),
    trial('bri-5', 'Bridget BnB', 'BnB', 'c.S → 5H → Stop and Dash.', [
      step('a', 'c.S', 'S', { buttons: ['S'], stance: 'stand' }),
      step('b', '5H', 'H', { buttons: ['H'], stance: 'stand' }),
      step('c', 'Stop and Dash', '↓↘→ + K', { buttons: ['K'], motion: 'qcf' }),
    ]),
  ],
}

const ggRam: CharacterDef = {
  id: 'ramlethal',
  name: 'Ramlethal',
  trials: [
    trial('ram-1', 'f.S poke', 'Beginner', 'Far slash.', [
      step('a', 'f.S', '→ + S', { buttons: ['S'], dirNeed: 'forward' }),
    ]),
    trial('ram-2', 'Sword toss', 'Easy', 'c.S into a quarter-circle toss.', [
      step('a', 'c.S', 'S', { buttons: ['S'], stance: 'stand' }),
      step('b', 'Sword Toss', '↓↘→ + P', { buttons: ['P'], motion: 'qcf' }),
    ]),
    trial('ram-3', 'Erarlumo', 'Medium', 'Rekka punches.', [
      step('a', 'c.S', 'S', { buttons: ['S'], stance: 'stand' }),
      step('b', 'Erarlumo', '↓↙← + P', { buttons: ['P'], motion: 'qcb' }),
      step('c', 'Erarlumo 2', 'P', { buttons: ['P'] }),
    ]),
    trial('ram-4', 'Dauro', 'Hard', 'Low crush into slash.', [
      step('a', '2K', '↓ + K', { buttons: ['K'], dirNeed: 'down' }),
      step('b', 'Dauro', '↓↘→ + K', { buttons: ['K'], motion: 'qcf' }),
    ]),
    trial('ram-5', 'Ram BnB', 'BnB', 'c.S → 5H → Sword Toss.', [
      step('a', 'c.S', 'S', { buttons: ['S'], stance: 'stand' }),
      step('b', '5H', 'H', { buttons: ['H'], stance: 'stand' }),
      step('c', 'Sword Toss', '↓↘→ + H', { buttons: ['H'], motion: 'qcf' }),
    ]),
  ],
}

const cotwPreecha: CharacterDef = {
  id: 'preecha',
  name: 'Preecha',
  trials: [
    trial('pre-1', 'Lights', 'Beginner', 'cr.LK → cr.LP.', [
      step('a', 'cr.LK', '↓ + LK', { buttons: ['LK'], stance: 'crouch', dirNeed: 'down' }),
      step('b', 'cr.LP', '↓ + LP', { buttons: ['LP'], stance: 'crouch', dirNeed: 'down' }),
    ]),
    trial('pre-2', 'Hurricane Kick', 'Easy', 'Lights into ↓↘→ + K.', [
      step('a', 'cr.LK', '↓ + LK', { buttons: ['LK'], stance: 'crouch', dirNeed: 'down' }),
      step('b', 'cr.LP', '↓ + LP', { buttons: ['LP'], stance: 'crouch', dirNeed: 'down' }),
      step('c', 'Hurricane Kick', '↓↘→ + K', { buttons: ['HK'], motion: 'qcf' }),
    ]),
    trial('pre-3', 'Rising Tackle', 'Medium', 'st.HP → →↓↘ + P.', [
      step('a', 'st.HP', 'HP', { buttons: ['HP'], stance: 'stand' }),
      step('b', 'Rising Tackle', '→↓↘ + P', { buttons: ['HP'], motion: 'dp' }),
    ]),
    trial('pre-4', 'REV cancel', 'Hard', 'Normal into REV Art.', [
      step('a', 'st.HP', 'HP', { buttons: ['HP'], stance: 'stand' }),
      step('b', 'REV Art', 'REV + HP', { buttons: ['REV', 'HP'] }),
    ]),
    trial('pre-5', 'Preecha BnB', 'BnB', 'Lights → Hurricane Kick → REV.', [
      step('a', 'cr.LK', '↓ + LK', { buttons: ['LK'], dirNeed: 'down' }),
      step('b', 'Hurricane Kick', '↓↘→ + HK', { buttons: ['HK'], motion: 'qcf' }),
      step('c', 'REV', 'REV', { buttons: ['REV'] }),
    ]),
  ],
}

const cotwMai: CharacterDef = {
  id: 'mai',
  name: 'Mai Shiranui',
  trials: [
    trial('mai-1', 'Kachousen', 'Beginner', 'st.HP → fan.', [
      step('a', 'st.HP', 'HP', { buttons: ['HP'], stance: 'stand' }),
      step('b', 'Kachousen', '↓↘→ + P', { buttons: ['HP'], motion: 'qcf' }),
    ]),
    trial('mai-2', 'Ryuuenbu', 'Easy', 'Cartwheel special.', [
      step('a', 'Ryuuenbu', '↓↙← + P', { buttons: ['HP'], motion: 'qcb' }),
    ]),
    trial('mai-3', 'Half-circle kick', 'Medium', '←↙↓↘→ + K.', [
      step('a', 'Hissatsu Shinobi Bachi', '←↙↓↘→ + K', {
        buttons: ['HK'],
        motion: 'hcf',
      }),
    ]),
    trial('mai-4', 'Fan cancel', 'Hard', 'cr.LK into Kachousen.', [
      step('a', 'cr.LK', '↓ + LK', { buttons: ['LK'], dirNeed: 'down' }),
      step('b', 'Kachousen', '↓↘→ + LP', { buttons: ['LP'], motion: 'qcf' }),
    ]),
    trial('mai-5', 'Mai BnB', 'BnB', 'st.HP → Kachousen → Ryuuenbu.', [
      step('a', 'st.HP', 'HP', { buttons: ['HP'], stance: 'stand' }),
      step('b', 'Kachousen', '↓↘→ + HP', { buttons: ['HP'], motion: 'qcf' }),
      step('c', 'Ryuuenbu', '↓↙← + HP', { buttons: ['HP'], motion: 'qcb' }),
    ]),
  ],
}

const cotwTerry: CharacterDef = {
  id: 'terry',
  name: 'Terry Bogard',
  trials: [
    trial('ter-1', 'Power Wave', 'Beginner', 'Classic fireball.', [
      step('a', 'Power Wave', '↓↘→ + P', { buttons: ['LP'], motion: 'qcf' }),
    ]),
    trial('ter-2', 'Burn Knuckle', 'Easy', 'cr.MK → Burn Knuckle.', [
      step('a', 'cr.MP', '↓ + HP', { buttons: ['HP'], stance: 'crouch', dirNeed: 'down' }),
      step('b', 'Burn Knuckle', '↓↙← + P', { buttons: ['HP'], motion: 'qcb' }),
    ]),
    trial('ter-3', 'Crack Shoot', 'Medium', 'Overhead kick special.', [
      step('a', 'Crack Shoot', '↓↙← + K', { buttons: ['HK'], motion: 'qcb' }),
    ]),
    trial('ter-4', 'Rising Tackle', 'Hard', 'Charge down DP.', [
      step('a', 'Rising Tackle', '[↓] ↑ + P', {
        buttons: ['HP'],
        motion: 'chargeDown',
        chargeDir: 'down',
        chargeFrames: 30,
      }),
    ]),
    trial('ter-5', 'Buster Wolf', 'BnB', 'Double quarter-circle super.', [
      step('a', 'cr.HK', '↓ + HK', { buttons: ['HK'], dirNeed: 'down' }),
      step('b', 'Buster Wolf', '↓↘→↓↘→ + K', { buttons: ['HK'], motion: 'qcf2' }),
    ]),
  ],
}

export const ROSTER: Record<GameId, CharacterDef[]> = {
  sf6: [sf6Chun, sf6Cammy, sf6Juri, sf6Ken, sf6Ryu],
  tekken8: [t8Lili, t8Reina, t8Jun, t8Kazuya],
  strive: [ggSol, ggKy, ggBridget, ggRam],
  cotw: [cotwPreecha, cotwMai, cotwTerry],
  '2xko': TWOXKO_ROSTER,
  bbcf: [],
  mbtl: [],
  dbfz: [],
  umvc3: [],
  usf4: [],
  mk1: [],
  tokon: [],
}

export function getCharacter(game: GameId, id: string): CharacterDef {
  return (
    ROSTER[game].find((c) => c.id === id) ??
    ROSTER[game][0] ?? { id, name: id, trials: [] }
  )
}
