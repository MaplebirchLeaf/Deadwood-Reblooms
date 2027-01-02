import type { Wardrobe } from '../Wardrobe';

export default class IvoryWraith {
  public static readonly outfits = { moonRobe: 'deadwood-reblooms:ivory-robe' };

  public static setOutfitRules(wardrobe: Wardrobe): void {
    let firstEncounter = false;
    maplebirch.on(':passageinit', () => {
      firstEncounter = maplebirch.passage.title === 'Lake Ruin Prison Intro 2' && !Memories.IvoryWraith.has('firstEncounter');
    });
    wardrobe.modify('Ivory Wraith', clothes => {
      if (V.museumAntiques?.antiques.antiqueivorynecklace !== 'notFound') return;
      if (firstEncounter) wardrobe.strip(clothes, ['upper', 'lower', 'hands']);
      wardrobe.put(clothes, 'deadwood-reblooms:ivory-necklace');
    });
  }

  public static style(npc: (typeof C.npc)['Ivory Wraith'], outfit?: string): void {
    const temple = outfit === 'monk';
    npc.hair_side_type = temple ? 'defined curl' : 'ruffled';
    npc.hair_fringe_type = temple ? 'loose' : 'sideswept braid';
    npc.hair_sides_length = 800;
    npc.hair_fringe_length = 200;
  }
}
