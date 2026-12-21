import { blazerUniform } from '../School';
import { temporary, type Clothes, type Wardrobe } from '../Wardrobe';

const summer = 'deadwood-reblooms:whitney-summer';
const hoodies = ['deadwood-reblooms:whitney-hoodie', 'deadwood-reblooms:whitney-monster', 'deadwood-reblooms:whitney-oversized'];

export default class Whitney {
  public static readonly tucked = [true, false] as const;
  public static readonly outfits = {
    Whitney: 'deadwood-reblooms:whitney-leather',
    get maleDefault() {
      return Whitney.casual;
    },
    get femaleDefault() {
      return Whitney.casual;
    },
    get maleSchoolBlazer() {
      return blazerUniform('Whitney', 'm', Time.days);
    },
    get femaleSchoolBlazer() {
      return blazerUniform('Whitney', 'f', Time.days);
    },
    get coldHoodie() {
      return maplebirch.get('DeadwoodReblooms')!.rand(`Whitney:hoodie:${Time.days}`).pick(hoodies)!;
    },
    maleSchoolSwim: 'deadwood-reblooms:swim-school-shorts',
    femaleSchoolSwim: 'deadwood-reblooms:swim-school-suit'
  };

  private static get casual(): string {
    return Time.season === 'summer' || Weather.temperature > 24 ? summer : 'deadwood-reblooms:whitney-sweater';
  }

  public static style(npc: typeof C.npc.Whitney): void {
    npc.hair_side_type = 'straight bob';
    npc.hair_fringe_type = 'emo left';
    npc.hair_sides_length = 600;
    npc.hair_fringe_length = 400;
  }

  public static register(wardrobe: Wardrobe): void {
    maplebirch.tool.macro.before('halloweenwhitney', () => {
      T.deadwood_reblooms_whitney_halloween = true;
    });
    wardrobe.wear('Whitney', '*', 'deadwood-reblooms:whitney-halloween', {
      temporary: true,
      when: () => T.deadwood_reblooms_whitney_halloween || /^(Whitney Trick|Kylar Halloween)\b/.test(maplebirch.passage.title)
    });
    temporary(wardrobe, 'Whitney', () => Time.season !== 'winter' && maplebirch.passage.title.startsWith('Whitney Beach'), Whitney.outfits.maleSchoolSwim, Whitney.outfits.femaleSchoolSwim);
    wardrobe.wear('Whitney', '*', 'naked', {
      temporary: true,
      when: () => {
        const title = maplebirch.passage.title;
        if (title.startsWith('Whitney Home Dawn Shower')) return !/ Dry (2|Return|Refuse 2|Alone)$/.test(title);
        return /^Bully (Rob Reversal|Alley Rob|Alley Sex|No Alley Sex)\b/.test(title);
      }
    });
    wardrobe.modify('Whitney', clothes => {
      const title = maplebirch.passage.title;
      if (
        (title === 'Whitney Home Knock' && Time.dayState === 'dawn') ||
        title.startsWith('Whitney Home Knock Dawn') ||
        (title.startsWith('Whitney Home Dawn') && !title.startsWith('Whitney Home Dawn Shower'))
      ) {
        wardrobe.strip(clothes, ['upper', 'under_upper']);
      }
    });
  }

  public static dress(wardrobe: Wardrobe, clothes: Clothes, key: string, gender: string, day: number): void {
    if (key === summer) {
      const random = maplebirch.get('DeadwoodReblooms')!.rand(`Whitney:summer:${day}`);
      if (gender === 'm') wardrobe.put(clothes, random.pick([summer, 'deadwood-reblooms:whitney-band', 'deadwood-reblooms:whitney-boxy'])!, 'upper');
      if (random.unit() < 0.5) wardrobe.put(clothes, 'deadwood-reblooms:whitney-denim');
    }
  }
}
