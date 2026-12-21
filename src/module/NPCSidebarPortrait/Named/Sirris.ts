export default class Sirris {
  public static readonly tucked = [true, false] as const;
  public static readonly outfits = {
    teacher: 'deadwood-reblooms:sirris-teacher',
    get townTurtleneck() {
      return Time.season === 'summer' ? 'deadwood-reblooms:sirris-sleeveless' : 'deadwood-reblooms:sirris-turtleneck';
    },
    townCollar: 'deadwood-reblooms:sirris-shirt',
    forestCamo: 'deadwood-reblooms:forest-camo'
  };

  public static style(npc: typeof C.npc.Sirris): void {
    const male = npc.gender === 'm';
    npc.hair_side_type = 'ponytail';
    npc.hair_fringe_type = 'straight tails';
    npc.hair_sides_length = male ? 400 : 800;
    npc.hair_fringe_length = male ? 200 : 400;
  }
}
