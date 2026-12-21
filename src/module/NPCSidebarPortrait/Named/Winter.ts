export default class Winter {
  public static readonly tucked = [true, false] as const;
  public static readonly outfits = {
    teacher: 'deadwood-reblooms:winter-teacher',
    forestCamo: 'deadwood-reblooms:forest-camo'
  };

  public static style(npc: typeof C.npc.Winter): void {
    const male = npc.gender === 'm';
    npc.hair_side_type = male ? 'neat' : 'messy bun';
    npc.hair_fringe_type = male ? 'middlepart' : 'tied back';
    npc.hair_sides_length = male ? 0 : 600;
    npc.hair_fringe_length = male ? 0 : 200;
  }
}
