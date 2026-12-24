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
}

export function bnbTracksFor(gameId: GameId): BnbTrackEntry[] {
  return BNB_TRACKS[gameId]
}

export function allBnbTracks(): BnbTrackEntry[] {
  return Object.values(BNB_TRACKS).flat()
}
