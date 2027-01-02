import type { Wardrobe } from '../Wardrobe';

export default class Zephyr {
  public static readonly tucked = [false, true] as const;
  public static readonly outfits = { Zephyr: 'deadwood-reblooms:captain' };

  public static setOutfitRules(wardrobe: Wardrobe): void {
    wardrobe.modify('Zephyr', clothes => {
      if (maplebirch.passage.title === 'Pirate Scum Deck Rape Finish' && V.enemyarousal >= V.enemyarousalmax) return;
      wardrobe.put(clothes, 'deadwood-reblooms:tricorn');
    });
  }

  public static style(npc: typeof C.npc.Zephyr): void {
    npc.hair_side_type = 'braid left';
    npc.hair_fringe_type = 'parted';
    npc.hair_sides_length = 600;
    npc.hair_fringe_length = 200;
  }
}
