import { formal, type Wardrobe } from '../Wardrobe';

export default class Harper {
  public static readonly tucked = [true, true] as const;
  public static readonly outfits = {
    get doctor() {
      if (maplebirch.passage.title.startsWith('Skyscraper Party')) return C.npc.Harper.pronoun === 'm' ? formal.maleFormal1 : formal.femaleFormal1;
      return 'deadwood-reblooms:harper';
    }
  };

  public static setOutfitRules(wardrobe: Wardrobe): void {
    wardrobe.modify('Harper', clothes => {
      if (maplebirch.passage.title === 'Asylum Pill Sit') wardrobe.put(clothes, 'deadwood-reblooms:harper-gas-mask');
    });
  }

  public static style(npc: typeof C.npc.Harper): void {
    const male = npc.gender === 'm';
    npc.hair_fringe_type = 'emo left';
    npc.hair_side_type = 'sleek';
    npc.hair_sides_length = male ? 400 : 600;
    npc.hair_fringe_length = male ? 200 : 400;
  }
}
