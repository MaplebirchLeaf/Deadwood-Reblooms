import { formal } from '../Wardrobe';

export default class Sam {
  public static readonly gownColour = 'red';
  public static readonly tucked = [true, false] as const;
  public static readonly outfits = {
    get samCardigan() {
      if (maplebirch.passage.title.startsWith('Chef Opening') || (V.location === 'cafe' && V.chef_state === 8)) {
        return C.npc.Sam.pronoun === 'm' ? 'deadwood-reblooms:business-suit' : formal.femaleFormal1;
      }
      return V.location === 'cafe' ? 'deadwood-reblooms:sam-chef' : 'deadwood-reblooms:sam-cardigan';
    }
  };

  public static style(npc: typeof C.npc.Sam): void {
    const male = npc.gender === 'm';
    npc.hair_side_type = male ? 'short' : 'messy bun';
    npc.hair_fringe_type = 'loose';
    npc.hair_sides_length = male ? 200 : 400;
    npc.hair_fringe_length = 200;
  }
}
