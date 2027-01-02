import type { Wardrobe } from '../Wardrobe';

export default class Eden {
  public static readonly outfits = {
    get Eden() {
      if (Eden.undressed) return 'naked';
      return V.edencoatjacket === 1 && (Eden.hunting || maplebirch.passage.title === 'Eden Jacket') ? 'deadwood-reblooms:eden-jacket' : 'deadwood-reblooms:eden-hunting';
    }
  };

  public static style(npc: typeof C.npc.Eden): void {
    npc.hair_fringe_type = 'bedhead';
    npc.hair_side_type = 'bedhead';
    npc.hair_sides_length = npc.gender === 'm' ? 400 : 600;
    npc.hair_fringe_length = npc.gender === 'm' ? 200 : 400;
  }

  private static get hunting(): boolean {
    return Time.hour >= 11 && Time.hour < 15 && V.daily.eden.hunting === 1;
  }

  private static get undressed(): boolean {
    const title = maplebirch.passage.title;
    if (title === 'Cabin Sleep') return !!T.sleepinterrupt;
    if (title === 'Street Eden Worried Go To Cabin 2') return true;
    if (title === 'Eden Spring Intro' || title === 'Eden Nightmare Morning') return false;
    return /^(Eden (Bath|Spring|Sleep|Nightmare)|Nightmare Eden|Clearing Spring|Eden Valentines (Bath [23]|Relax|Wash))\b/.test(title);
  }

  public static setOutfitRules(wardrobe: Wardrobe): void {
    wardrobe.modify('Eden', (clothes, { key }) => {
      if (key === 'naked') return;
      const title = maplebirch.passage.title;
      if (title.startsWith('Eden Wounds') && title !== 'Eden Wounds Nod') wardrobe.strip(clothes, ['upper', 'under_upper']);
      else if (V.edenscarf === 1 && Time.season === 'winter' && Eden.hunting) wardrobe.put(clothes, 'deadwood-reblooms:eden-scarf');
      if (title === 'Forest Eden Snare Oral' && V.phase === 0 && V.NPCList[0].penis === 'none') wardrobe.strip(clothes, ['lower', 'under_lower']);
    });
  }
}
