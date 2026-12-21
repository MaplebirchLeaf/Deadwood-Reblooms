export default class Niki {
  public static readonly outfits = {
    nikiCoat: 'deadwood-reblooms:niki-coat',
    forestCamo: 'deadwood-reblooms:forest-camo'
  };

  public static style(npc: typeof C.npc.Niki): void {
    npc.hair_side_type = npc.hair_fringe_type = 'sleek';
    npc.hair_sides_length = npc.gender === 'm' ? 200 : 600;
    npc.hair_fringe_length = 200;
  }
}
