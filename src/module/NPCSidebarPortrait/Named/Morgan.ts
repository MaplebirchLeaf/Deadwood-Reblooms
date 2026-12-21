import { formal, type Clothes, type Wardrobe } from '../Wardrobe';

export default class Morgan {
  public static readonly outfits = {
    get Morgan() {
      const title = maplebirch.passage.title;
      if (title === 'Sewers Sex Ed' || (V.phase === 1 && (title === 'Sewers Rape' || title === 'Sewers Rape Finish'))) return 'naked';
      return C.npc.Morgan.pronoun === 'f' ? formal.femaleFormal1 : formal.maleFormal1;
    }
  };

  public static dress(_wardrobe: Wardrobe, clothes: Clothes, key: string): void {
    if (key === 'naked') return;
    for (const part of [clothes.upper, clothes.lower]) Object.assign(part!, { integrity: 10 });
  }

  public static style(npc: typeof C.npc.Morgan): void {
    const male = npc.gender === 'm';
    npc.hair_side_type = 'ruffled';
    npc.hair_fringe_type = 'bedhead';
    npc.hair_sides_length = male ? 400 : 800;
    npc.hair_fringe_length = male ? 200 : 400;
  }
}
