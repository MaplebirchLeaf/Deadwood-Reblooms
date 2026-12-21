export default class Jordan {
  public static readonly outfits = {
    get jordanHabit() {
      const title = maplebirch.passage.title;
      if (['Temple Jordan Stay', 'Temple Jordan Sneak', 'Temple Jordan Masturbation Finish'].includes(title)) return 'naked';
      if (['Temple Jordan Apologise', 'Temple Jordan Flirt', 'Temple Jordan Run'].includes(title)) return 'deadwood-reblooms:towel';
      if (T.deadwood_reblooms_jordan_cowl || ['Temple', 'Temple Cloister Explore 2', 'Temple Chastity Replace'].includes(title)) return 'deadwood-reblooms:jordan-hood';
      return 'deadwood-reblooms:jordan';
    }
  };

  public static init(): void {
    if (maplebirch.passage.title === 'Temple Jordan') T.deadwood_reblooms_jordan_cowl = true;
  }

  public static style(npc: typeof C.npc.Jordan): void {
    npc.hair_side_type = 'neat';
    npc.hair_fringe_type = 'middlepart';
    npc.hair_sides_length = 1000;
    npc.hair_fringe_length = 400;
  }
}
