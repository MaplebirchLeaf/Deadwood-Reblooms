import type { Wardrobe } from '../Wardrobe';

export default class Remy {
  public static readonly outfits = { ridingFormal: 'deadwood-reblooms:remy-riding' };

  public static style(npc: typeof C.npc.Remy): void {
    const male = npc.gender === 'm';
    npc.hair_side_type = male ? 'neat' : 'messy bun';
    npc.hair_fringe_type = 'framed';
    npc.hair_sides_length = male ? 200 : 400;
    npc.hair_fringe_length = male ? 0 : 200;
  }

  public static setOutfitRules(wardrobe: Wardrobe): void {
    wardrobe.layer('Remy', 'deadwood-reblooms:remy-mask', () => ['saved', 'fallen', 'kicked'].includes(V.avery_fate));
    wardrobe.modify('Remy', clothes => {
      if (/^Farm (Work|Stage 5)\b/.test(maplebirch.passage.title)) wardrobe.strip(clothes, 'hands');
    });
  }
}
