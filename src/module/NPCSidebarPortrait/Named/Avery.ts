import { formal, type Wardrobe } from '../Wardrobe';

export default class Avery {
  public static readonly tucked = [false, true] as const;
  public static readonly outfits = {
    ...formal,
    femaleFormal1: 'deadwood-reblooms:split-evening-gown',
    get business() {
      return C.npc.Avery.pronoun === 'm' ? 'deadwood-reblooms:business-suit' : 'deadwood-reblooms:avery-skirt-suit';
    },
    get pyjamas() {
      return V.location === 'avery_mansion' && C.npc.Avery.pronoun === 'f' ? 'deadwood-reblooms:avery-nightgown' : 'deadwood-reblooms:pyjamas';
    }
  };

  private static get pool(): string | undefined {
    if (V.location === 'avery_mansion' && V.bus === 'avery_pool' && V.avery_mansion.schedule === 'pool') return V.avery_pool;
  }

  private static get bath(): string | undefined {
    const title = maplebirch.passage.title;
    if (/^Mansion Return Massage (Cute|Sophisticated|Alluring|Sex|Rape|Masturbate)/.test(title)) return 'naked';
    if (title.startsWith('Mansion Bathroom Avery Drying')) return 'towel';
    if (title.startsWith('Mansion Bathe ') || Avery.pool === 'swim' || Avery.pool === 'sunbathe') return 'naked';
    if (V.location === 'avery_mansion' && V.bus === 'avery_bathroom' && V.avery_mansion.schedule === 'bath') {
      if (V.daily.avery.morning_bath === 'drying') return 'towel';
      if (!V.daily.avery.morning_bath) return 'naked';
    }
    if (/^Avery Hotel (Bath|4$|(No |Stress )?Chat$|Slap$)/.test(title)) return 'naked';
    if (title.startsWith('Avery Spa End') || ['Avery Spa Refuse', 'Avery Spa Oral Finish', 'Avery Spa Rape Finish'].includes(title)) return 'towel';
    if (title.startsWith('Avery Spa') || (['Spa Work Start', 'Spa Work'].includes(title) && V.spa.personality === 'Avery')) return 'naked';
  }

  public static setOutfitRules(wardrobe: Wardrobe): void {
    wardrobe.wear('Avery', '*', 'deadwood-reblooms:towel', { when: () => Avery.bath === 'towel', temporary: true });
    wardrobe.wear('Avery', '*', 'naked', { when: () => Avery.bath === 'naked', temporary: true });
    wardrobe.wear('Avery', '*', 'deadwood-reblooms:avery-bathrobe', { when: () => /^Mansion Dungeon Candle (Return|Natural|Exaggerate|Resist|Sex)/.test(maplebirch.passage.title), temporary: true });
    wardrobe.modify('Avery', clothes => {
      const title = maplebirch.passage.title;
      const pool = Avery.pool;
      if (/^Skyscraper (Party (15|16|Struggle|Allow)|Ascend|Fall)$/.test(title)) wardrobe.put(clothes, 'deadwood-reblooms:avery-hound');
      else if (pool === 'swim') wardrobe.put(clothes, 'deadwood-reblooms:avery-goggles');
      else if (pool === 'sunbathe') wardrobe.put(clothes, 'deadwood-reblooms:avery-shades');
      else if (
        (V.phase !== 2 && ['Avery Hotel Lingerie', 'Avery Hotel Pajamas'].includes(title)) ||
        ['Avery Hotel No No No No Sex', 'Avery Valentines Sex', 'Avery Valentines Sex 2'].includes(title)
      ) {
        wardrobe.strip(clothes, ['upper', 'lower', 'neck', 'legs', 'feet']);
      }
    });
  }

  public static style(npc: typeof C.npc.Avery): void {
    const male = npc.gender === 'm';
    npc.hair_fringe_type = 'swept back';
    npc.hair_side_type = male ? 'neat' : 'princess wave';
    npc.hair_sides_length = male ? 0 : 600;
    npc.hair_fringe_length = male ? 0 : 400;
  }
}
