import { schoolColours } from '../Colours';
import { englishPlay, uniform } from '../School';
import { temporary, type Clothes, type Wardrobe } from '../Wardrobe';

const coat = 'deadwood-reblooms:sydney-coat';

export default class Sydney {
  public static readonly tucked = [true, false] as const;
  public static readonly outfits = {
    get maleSchoolLong() {
      return uniform('Sydney', 'm', Time.days);
    },
    get femaleSchoolLong() {
      return uniform('Sydney', 'f', Time.days);
    },
    get maleDefault() {
      return Sydney.work ?? 'deadwood-reblooms:sydney-vest';
    },
    get femaleDefault() {
      return Sydney.work ?? 'deadwood-reblooms:sydney-skirt';
    },
    maleSchoolSwimShirt: 'deadwood-reblooms:swim-school-shirt',
    femaleSchoolSwim: 'deadwood-reblooms:swim-school-suit',
    get coldTrench() {
      return Sydney.work ?? coat;
    },
    get neutralRobe() {
      return Sydney.robe(C.npc.Sydney.pronoun);
    }
  };

  private static robe(gender: string): string {
    if (V.sydney?.rank === 'priest') return 'deadwood-reblooms:jordan';
    if (V.sydney?.rank === 'monk') return gender === 'm' ? 'deadwood-reblooms:monk-habit' : 'deadwood-reblooms:long-nun-habit';
    return gender === 'm' ? 'deadwood-reblooms:initiate-robe' : 'deadwood-reblooms:novice-habit';
  }

  private static get atShop(): boolean {
    return V.location === 'adult_shop' || V.location === 'dilapidated_shop' || maplebirch.passage.title === 'Adult Shop Opening';
  }

  private static get work(): string | undefined {
    if (Sydney.atShop) return Sydney.shop('Sydney', C.npc.Sydney.pronoun, Time.days);
  }

  public static shop(name: string, gender: string, day: number): string {
    const school = day === Time.days ? Time.schoolDay : Time.isSchoolDay(new DateTime(Time.date).addDays(day - Time.days));
    return school ? uniform(name, gender, day) : Sydney.robe(gender);
  }

  public static style(npc: typeof C.npc.Sydney): void {
    const loose = V.sydney?.hair === 'loose';
    npc.hair_side_type = loose ? 'loose' : 'ponytail';
    npc.hair_fringe_type = loose ? 'loose' : 'straight tails';
    npc.hair_sides_length = npc.gender === 'm' ? 400 : 800;
    npc.hair_fringe_length = npc.gender === 'm' ? 200 : 400;
  }

  public static setOutfitRules(wardrobe: Wardrobe): void {
    maplebirch.on(':passagerender', passage => {
      if (passage.title === 'Sydney Hairdressers Sit 2' && V.sydneyStyle) Sydney.style(C.npc.Sydney);
    });
    wardrobe.base('Sydney', (clothes, { key }) => {
      if (key.startsWith('deadwood-reblooms:school-') && !Sydney.atShop) wardrobe.put(clothes, 'deadwood-reblooms:sydney-school');
    });
    englishPlay(wardrobe, 'Sydney');
    const swimming = (style: string) => () => {
      if (V.sydney?.swim !== style) return false;
      const title = maplebirch.passage.title;
      if (title === 'Sydney Shopping Swim Wait' || title === 'Sydney Shopping Swim Peek') return T.sydneyStatus?.includes('corrupt');
      return /^Sydney Beach(?:$| (?:Swimsuit|Swim|Tanning|Walk|Volleyball)\b)/.test(title);
    };
    const shorts = 'deadwood-reblooms:swim-board-shorts';
    const bikini = 'deadwood-reblooms:swim-bikini';
    temporary(wardrobe, 'Sydney', swimming('school'), Sydney.outfits.maleSchoolSwimShirt, Sydney.outfits.femaleSchoolSwim);
    temporary(wardrobe, 'Sydney', swimming('normal'), shorts, bikini);
    temporary(wardrobe, 'Sydney', swimming('lewd'), 'deadwood-reblooms:swim-speedo', 'deadwood-reblooms:swim-microkini');
    temporary(wardrobe, 'Sydney', swimming('crossdress'), bikini, shorts);
  }

  public static dress(wardrobe: Wardrobe, clothes: Clothes, key: string, gender: string, day: number): void {
    if (key.startsWith('deadwood-reblooms:swim-')) return;
    wardrobe.put(clothes, 'deadwood-reblooms:sydney-pendant');
    const glasses = V.sydney?.glasses ?? 'glasses';
    if (glasses === 'glasses' || glasses === 'playerbought') wardrobe.put(clothes, 'deadwood-reblooms:sydney-glasses');
    if (key.startsWith('deadwood-reblooms:play-')) return;
    if (gender === 'f' && clothes.head!.name === 'naked') wardrobe.put(clothes, 'deadwood-reblooms:white-hairpin');
    if (!key.startsWith('deadwood-reblooms:school-')) {
      if (key !== coat && key !== 'deadwood-reblooms:jordan') wardrobe.put(clothes, 'deadwood-reblooms:school-footwear');
      return;
    }
    schoolColours('Sydney', clothes, day);
    if (clothes.lower!.variable === 'schoolskirt' || clothes.lower!.variable === 'schoolskirtshort') {
      const { corruption, purity } = C.npc.Sydney;
      const skirt = corruption >= 10 ? 'sailor' : purity >= 50 ? 'long-skirt' : 'skirt';
      wardrobe.put(clothes, 'deadwood-reblooms:school-' + skirt, 'lower');
    }
  }
}
