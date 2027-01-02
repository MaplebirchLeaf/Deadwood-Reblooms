import type { Clothes, Wardrobe } from '../Wardrobe';

const sleep = 'deadwood-reblooms:alex-sleep';

export default class Alex {
  public static readonly outfits = {
    maleDefault: 'deadwood-reblooms:alex-trousers',
    femaleDefault: 'deadwood-reblooms:alex-denim-skirt',
    wildsFlannel: 'deadwood-reblooms:alex-farm',
    AlexJorts: 'deadwood-reblooms:alex-shorts',
    AlexSkirt: 'deadwood-reblooms:alex-skirt',
    coldCoat: 'deadwood-reblooms:alex-coat',
    maleAlexSleep: sleep,
    femaleAlexSleep: sleep,
    maleUndies: 'deadwood-reblooms:alex-boxers',
    femaleUndies: 'deadwood-reblooms:alex-boyshorts'
  };

  public static style(npc: typeof C.npc.Alex): void {
    const male = npc.gender === 'm';
    npc.hair_fringe_type = 'sweep';
    npc.hair_side_type = male ? 'ruffled' : 'fluffy ponytail';
    npc.hair_sides_length = male ? 400 : 600;
    npc.hair_fringe_length = male ? 200 : 400;
  }

  public static dress(wardrobe: Wardrobe, clothes: Clothes, key: string): void {
    if (key === sleep) wardrobe.strip(clothes, 'under_upper');
  }

  public static setOutfitRules(wardrobe: Wardrobe): void {
    wardrobe.wear('Alex', '*', sleep, {
      temporary: true,
      when: () => /^(Nightmare Alex|Farm (Bedroom Revenge|Alex (Bed|Birth|Hungover|Somno|Tease)))\b/.test(maplebirch.passage.title)
    });
    wardrobe.wear('Alex', '*', 'naked', {
      temporary: true,
      when: () => /^Farm (Spy$|Alex (Tease Demand|Hungover Sex)|Tending Alex Sex)/.test(maplebirch.passage.title)
    });
    wardrobe.modify('Alex', (clothes, { key }) => {
      const title = maplebirch.passage.title;
      if (title.startsWith('Farm Tending Alex Summer') && clothes.upper?.variable === 'flannel shirt') clothes.upper.altposition = 'alt';
      if (title === 'Farm Pigs Alex Watch' || (title === 'Farm Pigs Alex Scold' && currentSkillValue('tending') < 600)) wardrobe.strip(clothes, 'lower');
      if (key !== sleep) return;
      if (/^Farm (Bedroom Revenge|Alex (Tease$|Somno (2|Orgasm|Wake Sex)|Birth))/.test(title) || (/^Nightmare Alex (2|Rape)/.test(title) && C.npc.Alex.lust >= 60)) {
        wardrobe.strip(clothes, 'under_lower');
      }
    });
  }
}
