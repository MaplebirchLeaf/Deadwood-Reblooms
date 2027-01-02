import { formal, type Wardrobe } from '../Wardrobe';

export default class Darryl {
  public static readonly outfits = { ...formal, femaleFormal1: 'deadwood-reblooms:feathered-dress' };

  public static style(npc: typeof C.npc.Darryl): void {
    const male = npc.gender === 'm';
    npc.hair_fringe_type = 'framed';
    npc.hair_side_type = male ? 'short' : 'braided low bun';
    npc.hair_sides_length = male ? 0 : 400;
    npc.hair_fringe_length = male ? 0 : 200;
  }

  public static setOutfitRules(wardrobe: Wardrobe): void {
    wardrobe.layer('Darryl', () => {
      const misplaced = maplebirch.passage.title === 'Strip Club Management' && (V.phase2 === 1 || V.phase2 === 2 || V.phase === 3);
      return misplaced ? 'deadwood-reblooms:darryl-glasses-up' : 'deadwood-reblooms:darryl-glasses';
    });
  }
}
