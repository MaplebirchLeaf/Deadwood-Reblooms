export default class Charlie {
  public static readonly outfits = {
    dance: 'deadwood-reblooms:charlie-dance'
  };

  public static style(npc: typeof C.npc.Charlie): void {
    npc.hair_fringe_type = 'thin flaps';
    npc.hair_side_type = 'short';
    npc.hair_sides_length = 0;
    npc.hair_fringe_length = 0;
    npc.faceFreckles = true;
  }
}
