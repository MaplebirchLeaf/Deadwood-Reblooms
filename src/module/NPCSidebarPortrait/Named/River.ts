export default class River {
  public static readonly tucked = [true, true] as const;
  public static readonly outfits = {
    teacher: 'deadwood-reblooms:teacher',
    townCollar: 'deadwood-reblooms:river-shirt',
    get neutralRobe() {
      return C.npc.River.pronoun === 'm' ? 'deadwood-reblooms:monk-habit' : 'deadwood-reblooms:long-nun-habit';
    }
  };

  public static style(npc: typeof C.npc.River): void {
    const male = npc.gender === 'm';
    npc.hair_side_type = 'straight';
    npc.hair_fringe_type = 'middlepart';
    npc.hair_sides_length = male ? 200 : 800;
    npc.hair_fringe_length = male ? 0 : 200;
  }
}
