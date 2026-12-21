export default class Bailey {
  public static readonly tucked = [true, true] as const;
  public static readonly outfits = {
    townTurtleneck: 'deadwood-reblooms:bailey-home',
    baileyJacket: 'deadwood-reblooms:bailey-formal'
  };

  public static style(npc: typeof C.npc.Bailey): void {
    npc.hair_fringe_type = 'middlepart';
    npc.hair_side_type = 'neat';
    npc.hair_sides_length = npc.gender === 'm' ? 200 : 600;
    npc.hair_fringe_length = npc.gender === 'm' ? 0 : 400;
  }
}
