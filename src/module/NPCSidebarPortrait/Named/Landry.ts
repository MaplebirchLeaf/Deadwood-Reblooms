export default class Landry {
  public static readonly outfits = {
    maleLandry: 'deadwood-reblooms:landry-sweater',
    femaleLandry: 'deadwood-reblooms:landry-cardigan'
  };

  public static style(npc: typeof C.npc.Landry): void {
    const male = npc.gender === 'm';
    npc.hair_side_type = 'straight';
    npc.hair_fringe_type = 'framed';
    npc.hair_sides_length = male ? 0 : 200;
    npc.hair_fringe_length = male ? 0 : 200;
  }
}
