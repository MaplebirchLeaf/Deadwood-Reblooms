export default class Briar {
  public static readonly outfits = {
    maleBriar: 'deadwood-reblooms:briar-suit',
    femaleBriar: 'deadwood-reblooms:briar-gown'
  };

  public static style(npc: typeof C.npc.Briar): void {
    npc.hair_fringe_type = 'french bob';
    npc.hair_side_type = 'sleek';
    npc.hair_sides_length = 600;
    npc.hair_fringe_length = 200;
  }
}
