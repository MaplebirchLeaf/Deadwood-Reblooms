import { temporary, type Wardrobe } from '../Wardrobe';

export default class Wren {
  public static readonly outfits = {
    maleUndies: 'deadwood-reblooms:wren-briefs',
    femaleUndies: 'deadwood-reblooms:wren-panties',
    maleWren: 'deadwood-reblooms:wren-trousers',
    femaleWren: 'deadwood-reblooms:wren-skirt',
    prisonJumpsuit: 'deadwood-reblooms:prison-jumpsuit'
  };

  public static setOutfitRules(wardrobe: Wardrobe): void {
    wardrobe.wear('Wren', '*', Wren.outfits.prisonJumpsuit, { when: () => V.location === 'prison', temporary: true });
    const heist = () =>
      /^Wren Heist (Dance|Break|Exit|End)\b/.test(maplebirch.passage.title) || (maplebirch.passage.title === 'Deadwood Reblooms Street Service Door' && V.StreetLife?.raid?.extra === true);
    temporary(wardrobe, 'Wren', heist, 'deadwood-reblooms:waiter', 'deadwood-reblooms:waitress');
    wardrobe.modify('Wren', clothes => {
      if (!maplebirch.passage.title.startsWith('Estate ')) return;
      const cards = V.estate?.cards;
      if (cards?.wren_top === 0) wardrobe.strip(clothes, 'upper');
      if (cards?.wren_bottoms === 0) wardrobe.strip(clothes, 'lower');
      if (cards?.wren_under_top === 0) wardrobe.strip(clothes, 'under_upper');
      if (cards?.wren_under_bottoms === 0) wardrobe.strip(clothes, 'under_lower');
    });
  }

  public static style(npc: typeof C.npc.Wren): void {
    const male = npc.gender === 'm';
    npc.hair_side_type = 'ruffled';
    npc.hair_fringe_type = 'aerial';
    npc.hair_sides_length = male ? 0 : 200;
    npc.hair_fringe_length = male ? 0 : 200;
  }
}
