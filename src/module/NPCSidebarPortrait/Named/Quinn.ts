import { temporary, type Wardrobe } from '../Wardrobe';

export default class Quinn {
  public static readonly tucked = [true, true] as const;
  public static readonly outfits = {
    quinnSuit: 'deadwood-reblooms:business-suit',
    quinnSkirtSuit: 'deadwood-reblooms:quinn-skirt-suit',
    quinnCoat: 'deadwood-reblooms:quinn-coat',
    quinnFurCoat: 'deadwood-reblooms:quinn-fur-coat'
  };

  public static setOutfitRules(wardrobe: Wardrobe): void {
    const party = () => maplebirch.passage.title.startsWith('Mansion Party Quinn');
    temporary(wardrobe, 'Quinn', party, 'deadwood-reblooms:swim-speedo', 'deadwood-reblooms:swim-bikini');
    wardrobe.layer('Quinn', 'deadwood-reblooms:quinn-shades', party);
  }

  public static style(npc: typeof C.npc.Quinn): void {
    const male = npc.gender === 'm';
    npc.hair_side_type = male ? 'sleek' : 'neat';
    npc.hair_fringe_type = 'middlepart';
    npc.hair_sides_length = male ? 200 : 600;
    npc.hair_fringe_length = male ? 0 : 200;
  }
}
