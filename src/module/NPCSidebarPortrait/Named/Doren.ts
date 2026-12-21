export default class Doren {
  public static readonly tucked = [true, false] as const;
  public static readonly outfits = {
    get teacher() {
      return C.npc.Doren.pronoun === 'm' ? 'deadwood-reblooms:doren-waistcoat' : 'deadwood-reblooms:doren-blouse';
    },
    get townTrack() {
      return Doren.activity ?? 'deadwood-reblooms:tracksuit';
    },
    get townCollar() {
      return Doren.activity ?? (Time.season === 'autumn' || Time.season === 'winter' ? 'deadwood-reblooms:doren-polo-jumper' : 'deadwood-reblooms:doren-casual');
    },
    wildsWJumper: 'deadwood-reblooms:doren-jumper'
  };

  private static get activity(): string | undefined {
    const title = maplebirch.passage.title;
    if (title.startsWith('Doren Beach Volleyball')) return C.npc.Doren.gender === 'm' ? 'deadwood-reblooms:swim-board-shorts' : 'deadwood-reblooms:swim-bikini';
    if (title === 'Doren Jog' || title.startsWith('Doren Shower')) return 'deadwood-reblooms:tracksuit';
  }

  public static style(npc: typeof C.npc.Doren): void {
    const male = npc.gender === 'm';
    npc.hair_fringe_type = 'ruffled';
    npc.hair_side_type = 'ruffled';
    npc.hair_sides_length = male ? 200 : 400;
    npc.hair_fringe_length = male ? 0 : 200;
  }
}
