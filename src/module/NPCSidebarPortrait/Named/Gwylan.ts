import { temporary, type Clothes, type Wardrobe } from '../Wardrobe';

const robe = 'deadwood-reblooms:gwylan-robe';
const gown = 'deadwood-reblooms:gwylan-gown';
const fox = 'deadwood-reblooms:gwylan-fox';
const hat = 'deadwood-reblooms:gwylan-hat';
const shop = 'deadwood-reblooms:gwylan-shop';
const winter = 'deadwood-reblooms:gwylan-shop-winter';

export default class Gwylan {
  public static readonly tucked = [false, true] as const;
  public static readonly outfits = {
    maleDefault: 'deadwood-reblooms:gwylan-trousers',
    femaleDefault: 'deadwood-reblooms:gwylan-skirt',
    gwylanTown: 'deadwood-reblooms:gwylan-town',
    gwylanCold: 'deadwood-reblooms:gwylan-winter',
    maleWarm2: 'deadwood-reblooms:gwylan-shorts',
    femaleWarmTank: 'deadwood-reblooms:gwylan-boyshorts',
    witch: 'deadwood-reblooms:gwylan-witch',
    get gloomyTunic() {
      return Time.season === 'winter' ? winter : shop;
    },
    get ritualRobes() {
      return C.npc.Gwylan.pronoun === 'm' ? robe : gown;
    },
    vintageMale: 'deadwood-reblooms:vintage-pantsuit',
    vintageFemale: 'deadwood-reblooms:vintage-skirtsuit'
  };

  public static style(npc: typeof C.npc.Gwylan): void {
    const male = npc.gender === 'm';
    npc.hair_side_type = npc.hair_fringe_type = 'ruffled';
    npc.hair_sides_length = male ? 400 : 800;
    npc.hair_fringe_length = male ? 200 : 400;
  }

  public static dress(wardrobe: Wardrobe, clothes: Clothes, key: string): void {
    if (key === 'naked' || key === fox) return;
    if (key === shop || key === winter || key === hat) wardrobe.strip(clothes, ['under_upper', 'under_lower']);
    if (key === hat) return;
    const { vintageMale, vintageFemale } = Gwylan.outfits;
    if (key !== vintageMale && key !== vintageFemale) wardrobe.put(clothes, hat);
    if (key !== robe && key !== gown) wardrobe.put(clothes, 'deadwood-reblooms:gwylan-pendant');
  }

  public static setOutfitRules(wardrobe: Wardrobe): void {
    const title = () => maplebirch.passage.title;
    const { vintageMale, vintageFemale } = Gwylan.outfits;
    temporary(wardrobe, 'Gwylan', () => /^(Chef Opening Gwylan|Gwylan Yearning)/.test(title()), vintageMale, vintageFemale);
    temporary(wardrobe, 'Gwylan', () => /^(Forest Shop Caught (No Lewd|9$|10$)|Gwylan Lullaby Ask|Gwylan Ritual (Bait|Sex End))/.test(title()), robe, gown);
    wardrobe.wear('Gwylan', '*', hat, {
      temporary: true,
      when: () =>
        /^Gwylan Ritual (Start Garden|Start Forced|Forced Wash|Strip|Inspect|Wash|Drugged|Hypnosis|Rose|Abomination|Sex(?! End)|Bait End Wash)/.test(title()) ||
        (title() === 'Gwylan Ritual Bait End' && V.beastRitual.end !== 'failed')
    });
    wardrobe.wear('Gwylan', '*', 'naked', {
      temporary: true,
      when: () => /^(Forest Shop Dog Bed Sleep|Gwylan (Cream|Chef Cream|Yearning Sex(?! Finish)|Forest Run (Clearing Mount Persist|Sex)))/.test(title())
    });
    wardrobe.wear('Gwylan', '*', fox, {
      temporary: true,
      when: () => /^(Pub (Brown Fox|Avery Stones Fox End)|Mansion (Brown Fox|Fox Heist|Piano Fox|Party Remy Brown Fox|Mickey Interrupt)|Skyscraper (Save|Run) Rescue)/.test(title())
    });
    wardrobe.modify('Gwylan', (clothes, { key }) => {
      if (key === fox && title() !== 'Mansion Piano Fox 2') wardrobe.put(clothes, 'deadwood-reblooms:gwylan-mask');
    });
  }
}
