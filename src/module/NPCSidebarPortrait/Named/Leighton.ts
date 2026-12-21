import { formal } from '../Wardrobe';

export default class Leighton {
  public static readonly tucked = [true, true] as const;
  public static readonly outfits = {
    ...formal,
    get teacher() {
      return C.npc.Leighton.pronoun === 'm' ? 'deadwood-reblooms:suit-and-tie' : 'deadwood-reblooms:skirt-suit-and-tie';
    }
  };

  public static style(npc: typeof C.npc.Leighton): void {
    const male = npc.gender === 'm';
    npc.hair_side_type = male ? 'neat' : 'messy bun';
    npc.hair_fringe_type = 'split';
    npc.hair_sides_length = male ? 0 : 600;
    npc.hair_fringe_length = male ? 0 : 200;
  }
}
