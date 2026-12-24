import type { GameId } from '../engine/types'
import { hint, type BnbTrackEntry } from './trackTypes'

function track(
  gameId: GameId,
  rank: number,
  characterId: string,
  characterName: string,
  name: string,
  summary: string,
  steps: BnbTrackEntry['steps'],
  meta: Pick<BnbTrackEntry, 'tier' | 'role' | 'patchVersion' | 'sourceUrl'> = {},
): BnbTrackEntry {
  return {
    rank,
    gameId,
    characterId,
    characterName,
    trialId: `bnb-${gameId}-${characterId}`,
    name,
    summary,
    steps,
    ...meta,
  }
}

export const BNB_TRACKS: Record<GameId, BnbTrackEntry[]> = {
  sf6: [
    track('sf6', 1, 'ken', 'Ken', 'Ken rehearsal BnB', 'cr.MK into Jinrai, then the Gorai Axe Kick ender.', [
      hint('a', '2MK', 'Crouching Medium Kick'),
      hint('b', '236MK', 'MK Jinrai Kick'),
      hint('c', '236K~6MK', 'Gorai Axe Kick'),
    ]),
    track('sf6', 2, 'luke', 'Luke', 'Luke rehearsal BnB', 'cr.MP confirm into Flash Knuckle.', [
      hint('a', '2MP', 'Crouching Medium Punch'),
      hint('b', '214MP', 'MP Flash Knuckle'),
    ]),
    track('sf6', 3, 'chun-li', 'Chun-Li', 'Chun-Li rehearsal BnB', 'cr.MK into Medium Hundred Lightning Kicks.', [
      hint('a', '2MK', 'Crouching Medium Kick'),
      hint('b', '236MK', 'MK Hundred Lightning Kicks'),
    ]),
    track('sf6', 4, 'cammy', 'Cammy', 'Cammy rehearsal BnB', 'cr.MK into Spiral Arrow.', [
      hint('a', '2MK', 'Crouching Medium Kick'),
      hint('b', '236MK', 'MK Spiral Arrow'),
    ]),
    track('sf6', 5, 'juri', 'Juri', 'Juri rehearsal BnB', 'cr.MK into Ankensatsu.', [
      hint('a', '2MK', 'Crouching Medium Kick'),
      hint('b', '236MK', 'Ankensatsu'),
    ]),
    track('sf6', 6, 'akuma', 'Akuma', 'Akuma rehearsal BnB', 'cr.MK, Gou Hadoken, then Gou Shoryuken.', [
      hint('a', '2MK', 'Crouching Medium Kick'),
      hint('b', '236MP', 'MP Gou Hadoken'),
      hint('c', '623HP', 'HP Gou Shoryuken'),
    ]),
    track('sf6', 7, 'rashid', 'Rashid', 'Rashid rehearsal BnB', 'cr.MK into Eagle Spike.', [
      hint('a', '2MK', 'Crouching Medium Kick'),
      hint('b', '214MK', 'MK Eagle Spike'),
    ]),
    track('sf6', 8, 'jp', 'JP', 'JP rehearsal BnB', 'cr.MK into Stribog.', [
      hint('a', '2MK', 'Crouching Medium Kick'),
      hint('b', '236MP', 'MP Stribog'),
    ]),
    track('sf6', 9, 'ryu', 'Ryu', 'Ryu rehearsal BnB', 'cr.MK, Hadoken, then Shoryuken.', [
      hint('a', '2MK', 'Crouching Medium Kick'),
      hint('b', '236MP', 'MP Hadoken'),
      hint('c', '623HP', 'HP Shoryuken'),
    ]),
    track('sf6', 10, 'guile', 'Guile', 'Guile rehearsal BnB', 'cr.MK into a charged Sonic Boom.', [
      hint('a', '2MK', 'Crouching Medium Kick'),
      hint('b', '[4]6MP', 'MP Sonic Boom'),
    ]),
  ],
  tekken8: [
    track('tekken8', 1, 'jin', 'Jin', 'Jin rehearsal BnB', 'df+2 launcher into b+2.', [
      hint('a', 'df+2', 'Fiendish Rend'),
      hint('b', 'b+2', 'b+2'),
    ]),
    track('tekken8', 2, 'kazuya', 'Kazuya', 'Kazuya rehearsal BnB', 'df+2 into Wind God Fist.', [
      hint('a', 'df+2', 'Abolishing Fist'),
      hint('b', 'f,n,d,df+2', 'Wind God Fist'),
    ]),
    track('tekken8', 3, 'reina', 'Reina', 'Reina rehearsal BnB', 'df+2 into Electric Wind God Fist.', [
      hint('a', 'df+2', 'Queen Bee Stinger'),
      hint('b', 'f,n,d,df${justFrame}2', 'Electric Wind God Fist'),
    ]),
    track('tekken8', 4, 'bryan', 'Bryan', 'Bryan rehearsal BnB', 'df+2 into Jet Uppercut.', [
      hint('a', 'df+2', 'df+2'),
      hint('b', 'f,n,b+2', 'Jet Uppercut'),
    ]),
    track('tekken8', 5, 'king', 'King', 'King rehearsal BnB', 'df+2 into Elbow Sting.', [
      hint('a', 'df+2', 'df+2'),
      hint('b', 'df+1,2', 'Elbow Sting'),
    ]),
    track('tekken8', 6, 'devil-jin', 'Devil Jin', 'Devil Jin rehearsal BnB', 'df+2 into Electric Wind God Fist.', [
      hint('a', 'df+2', 'Bloody Glaive'),
      hint('b', 'f,n,d,df${justFrame}2', 'Electric Wind God Fist'),
    ]),
    track('tekken8', 7, 'heihachi', 'Heihachi', 'Heihachi rehearsal BnB', 'df+2 into Electric Wind God Fist.', [
      hint('a', 'df+2', 'df+2'),
      hint('b', 'f,n,d,df${justFrame}2', 'Electric Wind God Fist'),
    ]),
    track('tekken8', 8, 'steve', 'Steve', 'Steve rehearsal BnB', 'df+2 into Uppercut Cross Combo.', [
      hint('a', 'df+2', 'Crescent Hook'),
      hint('b', 'df+1,2', 'Uppercut Cross Combo'),
    ]),
    track('tekken8', 9, 'lee', 'Lee', 'Lee rehearsal BnB', 'df+2 into Rear Cross Punch.', [
      hint('a', 'df+2', 'Silver Uppercut'),
      hint('b', 'b+2', 'Rear Cross Punch'),
    ]),
    track('tekken8', 10, 'lili', 'Lili', 'Lili rehearsal BnB', 'df+2 into f+3, 3.', [
      hint('a', 'df+2', 'Orleans Sword'),
      hint('b', 'f+3', 'Circle Knee'),
    ]),
  ],
  strive: [
    track('strive', 1, 'sol', 'Sol Badguy', 'Sol rehearsal BnB', 'c.S, 5H, Bandit Revolver.', [
      hint('a', 'c.S', 'c.S'),
      hint('b', '5H', '5H'),
      hint('c', '236K', 'Bandit Revolver (1)'),
    ]),
    track('strive', 2, 'ky', 'Ky Kiske', 'Ky rehearsal BnB', 'c.S, 5H, Dire Eclat.', [
      hint('a', 'c.S', 'c.S'),
      hint('b', '5H', '5H'),
      hint('c', '214S', 'Dire Eclat'),
    ]),
    track('strive', 3, 'chipp-zanuff', 'Chipp Zanuff', 'Chipp rehearsal BnB', 'c.S, 5H, Alpha Blade.', [
      hint('a', 'c.S', 'c.S'),
      hint('b', '5H', '5H'),
      hint('c', '236P', 'Alpha Blade (Horizontal)'),
    ]),
    track('strive', 4, 'millia-rage', 'Millia Rage', 'Millia rehearsal BnB', 'c.S, 5H, Lust Shaker.', [
      hint('a', 'c.S', 'c.S'),
      hint('b', '5H', '5H'),
      hint('c', '214S', 'Lust Shaker'),
    ]),
    track('strive', 5, 'baiken', 'Baiken', 'Baiken rehearsal BnB', 'c.S, 5H, Tatami Gaeshi.', [
      hint('a', 'c.S', 'c.S'),
      hint('b', '5H', '5H'),
      hint('c', '236K', 'Tatami Gaeshi'),
    ]),
    track('strive', 6, 'ramlethal', 'Ramlethal Valentine', 'Ramlethal rehearsal BnB', 'c.S, 5H, S Bajoneto.', [
      hint('a', 'c.S', 'c.S'),
      hint('b', '5H', '5H'),
      hint('c', '236S', 'S Bajoneto'),
    ]),
    track('strive', 7, 'johnny', 'Johnny', 'Johnny rehearsal BnB', 'c.S, 5H, Ensenga.', [
      hint('a', 'c.S', 'c.S'),
      hint('b', '5H', '5H'),
      hint('c', '214H', 'Ensenga'),
    ]),
    track('strive', 8, 'nagoriyuki', 'Nagoriyuki', 'Nagoriyuki rehearsal BnB', 'c.S into Zarameyuki.', [
      hint('a', 'c.S', 'c.S'),
      hint('b', '236S', 'Zarameyuki'),
    ]),
    track('strive', 9, 'happy-chaos', 'Happy Chaos', 'Happy Chaos rehearsal BnB', 'c.S into Steady Aim.', [
      hint('a', 'c.S', 'c.S'),
      hint('b', '214S', 'Steady Aim'),
    ]),
    track('strive', 10, 'zato-1', 'Zato-1', 'Zato-1 rehearsal BnB', 'c.S, 5H, Invite Hell.', [
      hint('a', 'c.S', 'c.S'),
      hint('b', '5H', '5H'),
      hint('c', '22H', 'Invite Hell'),
    ]),
  ],
  cotw: [
    track('cotw', 1, 'terry', 'Terry Bogard', 'Terry rehearsal BnB', 'Close C into Burning Knuckle.', [
      hint('a', 'cl.C', 'close C'),
      hint('b', '214C', 'Burning Knuckle'),
    ]),
    track('cotw', 2, 'rock-howard', 'Rock Howard', 'Rock rehearsal BnB', 'Close C into Hard Edge.', [
      hint('a', 'cl.C', 'close C'),
      hint('b', '214C', 'Hard Edge'),
    ]),
    track('cotw', 3, 'mai', 'Mai Shiranui', 'Mai rehearsal BnB', 'Close C into Kachousen.', [
      hint('a', 'cl.C', 'close C'),
      hint('b', '236A/C', 'Kachousen'),
    ]),
    track('cotw', 4, 'preecha', 'Preecha', 'Preecha rehearsal BnB', 'Close C into Screw Leg.', [
      hint('a', 'cl.C', 'close C'),
      hint('b', '236D', 'Screw Leg'),
    ]),
    track('cotw', 5, 'kain-r-heinlein', 'Kain R. Heinlein', 'Kain rehearsal BnB', 'Close C into Schwarze Flamme.', [
      hint('a', 'cl.C', 'Close C'),
      hint('b', '236C', 'Schwarze Flamme'),
    ]),
    track('cotw', 6, 'hotaru-futaba', 'Hotaru Futaba', 'Hotaru rehearsal BnB', 'Close C into Hakki Shou.', [
      hint('a', 'cl.C', 'close C'),
      hint('b', '236C', 'Hakki Shou'),
    ]),
    track('cotw', 7, 'vox-reaper', 'Vox Reaper', 'Vox rehearsal BnB', 'Close C into Gou Dangai.', [
      hint('a', 'cl.C', 'close C'),
      hint('b', '236C', 'Gou Dangai'),
    ]),
    track('cotw', 8, 'b-jenet', 'B. Jenet', 'B. Jenet rehearsal BnB', 'Close C into The Hind.', [
      hint('a', 'cl.C', 'close C'),
      hint('b', '236D', 'The Hind'),
    ]),
    track('cotw', 9, 'tizoc', 'Tizoc', 'Tizoc rehearsal BnB', 'Close C into Artemis Rex.', [
      hint('a', 'cl.C', 'close C'),
      hint('b', '236D', 'Artemis Rex'),
    ]),
    track('cotw', 10, 'marco-rodrigues', 'Marco Rodrigues', 'Marco rehearsal BnB', 'Close C into Ko\'ou Ken.', [
      hint('a', 'cl.C', 'close C'),
      hint('b', '236C', 'Ko\'ou Ken'),
    ]),
  ],
  '2xko': [
    track('2xko', 1, 'vi', 'Vi', 'Vi rehearsal BnB', 'Low confirm into Vault Breaker.', [
      hint('a', '2M', '2M'),
      hint('b', '5M', '5M'),
      hint('c', '5H', '5H'),
      hint('d', '5S1', '5S1'),
    ]),
    track('2xko', 2, 'ahri', 'Ahri', 'Ahri rehearsal BnB', 'Midscreen string into the launcher.', [
      hint('a', '5M', '5M'),
      hint('b', '5H', '5H'),
      hint('c', '2H', '2H'),
      hint('d', 'j.M', 'j.M'),
      hint('e', 'j.H', 'j.H'),
    ]),
    track('2xko', 3, 'ekko', 'Ekko', 'Ekko rehearsal BnB', 'Close string into Timewinder.', [
      hint('a', '5M', '5M'),
      hint('b', '2H', '2H'),
      hint('c', 'j.M', 'j.M'),
      hint('d', 'j.H', 'j.H'),
      hint('e', '5S2', '5S2'),
    ]),
    track('2xko', 4, 'yasuo', 'Yasuo', 'Yasuo rehearsal BnB', 'Stance string into 6S1.', [
      hint('a', '5M', '5M'),
      hint('b', '5H', '5H'),
      hint('c', '2S1', '2S1'),
      hint('d', '6S1', '6S1'),
    ]),
    track('2xko', 5, 'jinx', 'Jinx', 'Jinx rehearsal BnB', 'Zoner confirm into the launcher.', [
      hint('a', '5L', '5L'),
      hint('b', '5M', '5M'),
      hint('c', '5H', '5H'),
      hint('d', '2H', '2H'),
    ]),
    track('2xko', 6, 'darius', 'Darius', 'Darius rehearsal BnB', 'Close string into 5S1.', [
      hint('a', '5M', '5M'),
      hint('b', '5H', '5H'),
      hint('c', '5S1', '5S1'),
    ]),
    track('2xko', 7, 'braum', 'Braum', 'Braum rehearsal BnB', 'Close string into 6H.', [
      hint('a', '5M', '5M'),
      hint('b', '5H', '5H'),
      hint('c', '6H', '6H'),
    ]),
    track('2xko', 8, 'illaoi', 'Illaoi', 'Illaoi rehearsal BnB', 'Close string into 6S1.', [
      hint('a', '5M', '5M'),
      hint('b', '5H', '5H'),
      hint('c', '6S1', '6S1'),
    ]),
    track('2xko', 9, 'sett', 'Sett', 'Sett rehearsal BnB', 'Close string into 6S1.', [
      hint('a', '5M', '5M'),
      hint('b', '5H', '5H'),
      hint('c', '6S1', '6S1'),
    ]),
    track('2xko', 10, 'akali', 'Akali', 'Akali rehearsal BnB', 'Light string into 5H.', [
      hint('a', '5L', '5L'),
      hint('b', '5M', '5M'),
      hint('c', '5H', '5H'),
    ]),
  ],
  bbcf: [
    track('bbcf', 1, 'ragna-the-bloodedge', 'Ragna the Bloodedge', 'Ragna rehearsal BnB', '5B, 5C, Hell\'s Fang.', [
      hint('a', '5B', '5B'),
      hint('b', '5C', '5C'),
      hint('c', '214A', "Hell's Fang"),
    ]),
    track('bbcf', 2, 'jin-kisaragi', 'Jin Kisaragi', 'Jin rehearsal BnB', '5B, 5C, Fubuki.', [
      hint('a', '5B', '5B'),
      hint('b', '5C', '5C'),
      hint('c', '623B', 'Fubuki'),
    ]),
    track('bbcf', 3, 'noel-vermillion', 'Noel Vermillion', 'Noel rehearsal BnB', '5B into Optic Barrel.', [
      hint('a', '5B', '5B'),
      hint('b', '236A', 'A Type XI: Optic Barrel'),
    ]),
    track('bbcf', 4, 'rachel-alucard', 'Rachel Alucard', 'Rachel rehearsal BnB', '5C into Tiny Lobelia.', [
      hint('a', '5C', '5C'),
      hint('b', '236A', 'Tiny Lobelia A'),
    ]),
    track('bbcf', 5, 'carl-clover', 'Carl Clover', 'Carl rehearsal BnB', '5C into Vivace.', [
      hint('a', '5C', '5C'),
      hint('b', '236A', 'A Vivace'),
    ]),
    track('bbcf', 6, 'hakumen', 'Hakumen', 'Hakumen rehearsal BnB', '5C into Gurren.', [
      hint('a', '5C', '5C'),
      hint('b', '214A', 'Gurren'),
    ]),
    track('bbcf', 7, 'nu-13', 'Nu-13', 'Nu rehearsal BnB', '5B, 5C gatling.', [
      hint('a', '5B', '5B'),
      hint('b', '5C', '5C'),
    ]),
    track('bbcf', 8, 'hazama', 'Hazama', 'Hazama rehearsal BnB', '5C into Bloody Fangs.', [
      hint('a', '5C', '5C'),
      hint('b', '236C', 'Bloody Fangs'),
    ]),
    track('bbcf', 9, 'naoto-kurogane', 'Naoto Kurogane', 'Naoto rehearsal BnB', '5C into Banishing Fang.', [
      hint('a', '5C', '5C'),
      hint('b', '236B', 'Banishing Fang'),
    ]),
    track('bbcf', 10, 'mai-natsume', 'Mai Natsume', 'Mai rehearsal BnB', '5C into Himeyuri.', [
      hint('a', '5C', '5C'),
      hint('b', '236A', 'A Himeyuri'),
    ]),
  ],
  mbtl: [
    track('mbtl', 1, 'shiki-tohno', 'Shiki Tohno', 'Shiki rehearsal BnB', '5B, 5C, 236A.', [
      hint('a', '5B', '5B'),
      hint('b', '5C', '5C'),
      hint('c', '236A', '236A'),
    ]),
    track('mbtl', 2, 'ciel', 'Ciel', 'Ciel rehearsal BnB', '5B, 2C, 214B.', [
      hint('a', '5B', '5B'),
      hint('b', '2C', '2C'),
      hint('c', '214B', '214B'),
    ]),
    track('mbtl', 3, 'aoko-aozaki', 'Aoko Aozaki', 'Aoko rehearsal BnB', '5B, 5C, 236A.', [
      hint('a', '5B', '5B'),
      hint('b', '5C', '5C'),
      hint('c', '236A', '236A'),
    ]),
    track('mbtl', 4, 'red-arcueid', 'Red Arcueid', 'Red Arcueid rehearsal BnB', '5B, 2C, 236A.', [
      hint('a', '5B', '5B'),
      hint('b', '2C', '2C'),
      hint('c', '236A', '236A'),
    ]),
    track('mbtl', 5, 'arcueid-brunestud', 'Arcueid Brunestud', 'Arcueid rehearsal BnB', '5A into 236A.', [
      hint('a', '5A', '5A'),
      hint('b', '236A', '236A'),
    ]),
    track('mbtl', 6, 'hisui', 'Hisui', 'Hisui rehearsal BnB', '2A, 2B, 236A.', [
      hint('a', '2A', '2A'),
      hint('b', '2B', '2B'),
      hint('c', '236A', '236A'),
    ]),
    track('mbtl', 7, 'kohaku', 'Kohaku', 'Kohaku rehearsal BnB', '236A into 214A.', [
      hint('a', '236A', '236A'),
      hint('b', '214A', '214A'),
    ]),
    track('mbtl', 8, 'vlov-arkhangel', 'Vlov Arkhangel', 'Vlov rehearsal BnB', '5A, 2C, 214A.', [
      hint('a', '5A', '5A'),
      hint('b', '2C', '2C'),
      hint('c', '214A', '214A'),
    ]),
    track('mbtl', 9, 'michael-roa-valdamjong', 'Michael Roa Valdamjong', 'Roa rehearsal BnB', '2A, 2B, 236A.', [
      hint('a', '2A', '2A'),
      hint('b', '2B', '2B'),
      hint('c', '236A', '236A'),
    ]),
    track('mbtl', 10, 'saber', 'Saber', 'Saber rehearsal BnB', '236A into 214A.', [
      hint('a', '236A', '236A'),
      hint('b', '214A', '214A'),
    ]),
  ],
  dbfz: [
    track('dbfz', 1, 'cell', 'Cell', 'Cell rehearsal BnB', '2M, 5M, Rolling Crush.', [
      hint('a', '2M', '2M'),
      hint('b', '5M', '5M'),
      hint('c', '236L', 'L Rolling Crush'),
    ]),
    track('dbfz', 2, 'gohan-adult', 'Gohan (Adult)', 'Adult Gohan rehearsal BnB', '2M, 5M, Jet Uppercut.', [
      hint('a', '2M', '2M'),
      hint('b', '5M', '5M'),
      hint('c', '236L Level 0', 'L Jet Uppercut (Level 0)'),
    ]),
    track('dbfz', 3, 'vegito-ssgss', 'Vegito (SSGSS)', 'Vegito rehearsal BnB', '2M, 5M, Spiral Heel Shot.', [
      hint('a', '2M', '2M'),
      hint('b', '5M', '5M'),
      hint('c', '236L', 'L Spiral Heel Shot'),
    ]),
    track('dbfz', 4, 'gogeta-ssgss', 'Gogeta (SSGSS)', 'Gogeta rehearsal BnB', '2M, 5M, Soul Strike.', [
      hint('a', '2M', '2M'),
      hint('b', '5M', '5M'),
      hint('c', '236L', 'L Soul Strike'),
    ]),
    track('dbfz', 5, 'goku', 'Goku', 'Goku rehearsal BnB', '2M, 5M, 5H.', [
      hint('a', '2M', '2M'),
      hint('b', '5M', '5M'),
      hint('c', '5H', '5H'),
    ]),
    track('dbfz', 6, 'vegeta', 'Vegeta', 'Vegeta rehearsal BnB', '2M, 5M, 5H.', [
      hint('a', '2M', '2M'),
      hint('b', '5M', '5M'),
      hint('c', '5H', '5H'),
    ]),
    track('dbfz', 7, 'kid-buu', 'Kid Buu', 'Kid Buu rehearsal BnB', '2M, 5M, 5H.', [
      hint('a', '2M', '2M'),
      hint('b', '5M', '5M'),
      hint('c', '5H', '5H'),
    ]),
    track('dbfz', 8, 'bardock', 'Bardock', 'Bardock rehearsal BnB', '2M, 5M, 5H.', [
      hint('a', '2M', '2M'),
      hint('b', '5M', '5M'),
      hint('c', '5H', '5H'),
    ]),
    track('dbfz', 9, 'hit', 'Hit', 'Hit rehearsal BnB', '2M, 5M, 5H.', [
      hint('a', '2M', '2M'),
      hint('b', '5M', '5M'),
      hint('c', '5H', '5H'),
    ]),
    track('dbfz', 10, 'goku-ultra-instinct', 'Goku (Ultra Instinct)', 'UI Goku rehearsal BnB', '2M, 5M, 5H.', [
      hint('a', '2M', '2M'),
      hint('b', '5M', '5M'),
      hint('c', '5H', '5H'),
    ]),
  ],
  umvc3: [
    track('umvc3', 1, 'magneto', 'Magneto', 'Magneto rehearsal BnB', '5M, 5H, Disruptor.', [
      hint('a', '5M', 'Stand Medium'),
      hint('b', '5H', 'Stand Heavy'),
      hint('c', '236X', 'Electromagnetic Disruptor'),
    ]),
    track('umvc3', 2, 'dante', 'Dante', 'Dante rehearsal BnB', '5M, 5H, Crystal.', [
      hint('a', '5M', 'Stand Medium'),
      hint('b', '5H', 'Stand Heavy'),
      hint('c', '236M', 'Crystal'),
    ]),
    track('umvc3', 3, 'zero', 'Zero', 'Zero rehearsal BnB', '5M, 5H, Ryuenjin.', [
      hint('a', '5M', '5M'),
      hint('b', '5H', '5H'),
      hint('c', '623X', 'Ryuenjin'),
    ]),
    track('umvc3', 4, 'vergil', 'Vergil', 'Vergil rehearsal BnB', '5M, 5H, Judgment Cut.', [
      hint('a', '5M', 'Stand Medium'),
      hint('b', '5H', 'Stand Heavy'),
      hint('c', '236X', 'Judgment Cut'),
    ]),
    track('umvc3', 5, 'doctor-doom', 'Doctor Doom', 'Doom rehearsal BnB', '5M into Plasma Beam.', [
      hint('a', '5M', 'Stand Medium'),
      hint('b', '236X', 'Plasma Beam'),
    ]),
    track('umvc3', 6, 'morrigan', 'Morrigan', 'Morrigan rehearsal BnB', 'Soul Fist into Shadow Blade.', [
      hint('a', '236X', 'Soul Fist'),
      hint('b', '623X', 'Shadow Blade'),
    ]),
    track('umvc3', 7, 'wolverine', 'Wolverine', 'Wolverine rehearsal BnB', 'Berserker Barrage into Tornado Claw.', [
      hint('a', '236X', 'Berserker Barrage'),
      hint('b', '623X', 'Tornado Claw'),
    ]),
    track('umvc3', 8, 'spencer', 'Spencer', 'Spencer rehearsal BnB', 'Launcher into Wire Grapple.', [
      hint('a', 'S', 'Launcher/Special'),
      hint('b', '236X', 'Wire Grapple'),
    ]),
    track('umvc3', 9, 'wesker', 'Wesker', 'Wesker rehearsal BnB', 'Cobra Strike into Ghost Butterfly.', [
      hint('a', '236L', 'Cobra Strike'),
      hint('b', '236M', 'Ghost Butterfly'),
    ]),
    track('umvc3', 10, 'phoenix', 'Phoenix', 'Phoenix rehearsal BnB', 'TK Shot into TK Overdrive.', [
      hint('a', '236X', 'TK Shot'),
      hint('b', '623X', 'TK Overdrive'),
    ]),
  ],
  usf4: [
    track('usf4', 1, 'evil-ryu', 'Evil Ryu', 'Evil Ryu rehearsal BnB', 'Crouch MK into Hadoken.', [
      hint('a', 'Crouch MK', 'Crouch MK'),
      hint('b', 'Hadoken', 'Hadoken'),
    ]),
    track('usf4', 2, 'c-viper', 'C. Viper', 'C. Viper rehearsal BnB', 'Crouch MK into Seismic Hammer.', [
      hint('a', 'Crouch MK', 'Crouch MK'),
      hint('b', 'Seismo', 'Seismic Hammer'),
    ]),
    track('usf4', 3, 'sakura', 'Sakura', 'Sakura rehearsal BnB', 'Crouch MK into Hadoken.', [
      hint('a', 'Crouch MK', 'Crouch MK'),
      hint('b', 'Hadoken (Lv1)', 'Hadoken'),
    ]),
    track('usf4', 4, 'yun', 'Yun', 'Yun rehearsal BnB', 'Crouch MK into Close MP.', [
      hint('a', 'Crouch MK', 'Crouch MK'),
      hint('b', 'Close MP', 'Close MP'),
    ]),
    track('usf4', 5, 'yang', 'Yang', 'Yang rehearsal BnB', 'Crouch MK into Close MP.', [
      hint('a', 'Crouch MK', 'Crouch MK'),
      hint('b', 'Close MP', 'Close MP'),
    ]),
    track('usf4', 6, 'akuma', 'Akuma', 'Akuma rehearsal BnB', 'Crouch MK into Close MP.', [
      hint('a', 'Crouch MK', 'Crouch MK'),
      hint('b', 'Close MP', 'Close MP'),
    ]),
    track('usf4', 7, 'elena', 'Elena', 'Elena rehearsal BnB', 'Crouch MK into Stand MP.', [
      hint('a', 'Crouch MK', 'Crouch MK'),
      hint('b', 'Stand MP', 'Stand MP'),
    ]),
    track('usf4', 8, 'ibuki', 'Ibuki', 'Ibuki rehearsal BnB', 'Crouch MK into Close MP.', [
      hint('a', 'Crouch MK', 'Crouch MK'),
      hint('b', 'Close MP', 'Close MP'),
    ]),
    track('usf4', 9, 'dudley', 'Dudley', 'Dudley rehearsal BnB', 'Crouch MK into Stand MP.', [
      hint('a', 'Crouch MK', 'Crouch MK'),
      hint('b', 'Stand MP', 'Stand MP'),
    ]),
    track('usf4', 10, 'makoto', 'Makoto', 'Makoto rehearsal BnB', 'Crouch MK into Stand MP.', [
      hint('a', 'Crouch MK', 'Crouch MK'),
      hint('b', 'Stand MP', 'Stand MP'),
    ]),
  ],
  mk1: [
    track('mk1', 1, 'johnny-cage', 'Johnny Cage', 'Johnny Cage rehearsal BnB', '1 into Shadow Kick.', [
      hint('a', '1', 'Standing Front Punch'),
      hint('b', 'BF4', 'Shadow Kick'),
    ]),
    track('mk1', 2, 'kenshi', 'Kenshi', 'Kenshi rehearsal BnB', '1 into Soul Charge.', [
      hint('a', '1', 'Standing Front Punch'),
      hint('b', 'BF2', 'Soul Charge'),
    ]),
    track('mk1', 3, 'scorpion', 'Scorpion', 'Scorpion rehearsal BnB', '1 into Spear.', [
      hint('a', '1', 'Standing Front Punch'),
      hint('b', 'bf1', 'Spear'),
    ]),
    track('mk1', 4, 'smoke', 'Smoke', 'Smoke rehearsal BnB', '1 into Vicious Vapors.', [
      hint('a', '1', 'Standing Front Punch'),
      hint('b', 'BF3', 'Vicious Vapors'),
    ]),
    track('mk1', 5, 'raiden', 'Raiden', 'Raiden rehearsal BnB', '1 into Electric Fly.', [
      hint('a', '1', 'Standing Front Punch'),
      hint('b', 'BF3', 'Electric Fly'),
    ]),
    track('mk1', 6, 'liu-kang', 'Liu Kang', 'Liu Kang rehearsal BnB', '1 into Cosmic Flame.', [
      hint('a', '1', 'Standing Front Punch'),
      hint('b', 'BF1', 'Cosmic Flame'),
    ]),
    track('mk1', 7, 'sub-zero', 'Sub-Zero', 'Sub-Zero rehearsal BnB', '1 into ice special.', [
      hint('a', '1', 'Standing Front Punch'),
      hint('b', 'BF2', 'Back, Forward + Back Punch'),
    ]),
    track('mk1', 8, 'mileena', 'Mileena', 'Mileena rehearsal BnB', '1 into Straight Sai.', [
      hint('a', '1', 'Standing Front Punch'),
      hint('b', 'BF1', 'Straight Sai'),
    ]),
    track('mk1', 9, 'reptile', 'Reptile', 'Reptile rehearsal BnB', '1 into Elbow Dash.', [
      hint('a', '1', 'Standing Front Punch'),
      hint('b', 'BF2', 'Elbow Dash'),
    ]),
    track('mk1', 10, 'ashrah', 'Ashrah', 'Ashrah rehearsal BnB', '1, 12 string.', [
      hint('a', '1', "Heaven's Palm"),
      hint('b', '12', 'Final Blessing'),
    ]),
  ],
  tokon: [
    track('tokon', 1, 'storm', 'Storm', 'Storm rehearsal BnB', '5M, 5H, Lightning Strike.', [
      hint('a', '5M', '5M'),
      hint('b', '5H', '5H'),
      hint('c', '236L', 'L Lightning Strike'),
    ]),
    track('tokon', 2, 'spider-man', 'Spider-Man', 'Spider-Man rehearsal BnB', '5M, 5H, Web Shot.', [
      hint('a', '5M', '5M'),
      hint('b', '5H', '5H'),
      hint('c', '236L', 'L Web Shot'),
    ]),
    track('tokon', 3, 'magneto', 'Magneto', 'Magneto rehearsal BnB', '5M, 5H, Magnetic Blast.', [
      hint('a', '5M', '5M'),
      hint('b', '5H', '5H'),
      hint('c', '236L', 'L Magnetic Blast'),
    ]),
    track('tokon', 4, 'wolverine', 'Wolverine', 'Wolverine rehearsal BnB', '5M, 5H, X-Force.', [
      hint('a', '5M', '5M'),
      hint('b', '5H', '5H'),
      hint('c', '236L', 'L X-Force'),
    ]),
    track('tokon', 5, 'iron-man', 'Iron Man', 'Iron Man rehearsal BnB', '5L, 5M, 5H.', [
      hint('a', '5L', '5L'),
      hint('b', '5M', '5M'),
      hint('c', '5H', '5H'),
    ]),
    track('tokon', 6, 'captain-america', 'Captain America', 'Captain America rehearsal BnB', '5L, 5M, 2H.', [
      hint('a', '5L', '5L'),
      hint('b', '5M', '5M'),
      hint('c', '2H', '2H'),
    ]),
    track('tokon', 7, 'doctor-doom', 'Doctor Doom', 'Doctor Doom rehearsal BnB', '5L, 5M, 5H.', [
      hint('a', '5L', '5L'),
      hint('b', '5M', '5M'),
      hint('c', '5H', '5H'),
    ]),
    track('tokon', 8, 'star-lord', 'Star-Lord', 'Star-Lord rehearsal BnB', '5L, 5M, 5H.', [
      hint('a', '5L', '5L'),
      hint('b', '5M', '5M'),
      hint('c', '5H', '5H'),
    ]),
    track('tokon', 9, 'ms-marvel', 'Ms. Marvel', 'Ms. Marvel rehearsal BnB', '5L, 5M, 2H.', [
      hint('a', '5L', '5L'),
      hint('b', '5M', '5M'),
      hint('c', '2H', '2H'),
    ]),
    track('tokon', 10, 'hulk', 'Hulk', 'Hulk rehearsal BnB', '5L, 5M, 5H.', [
      hint('a', '5L', '5L'),
      hint('b', '5M', '5M'),
      hint('c', '5H', '5H'),
    ]),
  ],
}

export function bnbTracksFor(gameId: GameId): BnbTrackEntry[] {
  return BNB_TRACKS[gameId]
}

export function allBnbTracks(): BnbTrackEntry[] {
  return Object.values(BNB_TRACKS).flat()
}
