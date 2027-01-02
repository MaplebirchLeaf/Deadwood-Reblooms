import { robinLongUniform, robinUniform } from '../School';
import { temporary, type Clothes, type Wardrobe } from '../Wardrobe';

const shorts = 'deadwood-reblooms:robin-shorts';
const sundress = 'deadwood-reblooms:robin-sundress';

export default class Robin {
  public static readonly tucked = [true, false] as const;

  public static readonly outfits = {
    maleDefault: 'deadwood-reblooms:robin-trousers',
    femaleDefault: 'deadwood-reblooms:robin-skirt',
    get maleSchool() {
      return robinUniform('Robin', 'm', Time.days);
    },
    get femaleSchool() {
      return robinUniform('Robin', 'f', Time.days);
    },
    get maleSchoolLong() {
      return robinLongUniform('Robin', 'm', Time.days);
    },
    get femaleSchoolLong() {
      return robinLongUniform('Robin', 'f', Time.days);
    },
    maleSchoolSwimShirt: 'deadwood-reblooms:swim-school-shirt',
    femaleSchoolSwim: 'deadwood-reblooms:swim-school-suit',
    maleTown1: shorts,
    femaleTown1: sundress,
    maleWarm1: shorts,
    femaleWarm1: sundress,
    coldPuffer: 'deadwood-reblooms:robin-puffer',
    coldHoodie: 'deadwood-reblooms:robin-hoodie',
    pyjamas: 'deadwood-reblooms:pyjamas',
    witch: 'deadwood-reblooms:robin-witch',
    get ghost() {
      if (/^Robin Trick (7|Hug|Talk|Kiss)/.test(maplebirch.passage.title)) return C.npc.Robin.pronoun === 'm' ? shorts : sundress;
      return 'deadwood-reblooms:robin-ghost';
    },
    vampire: 'deadwood-reblooms:robin-vampire',
    robinGiftShirt: shorts,
    robinGiftSundress: sundress,
    robinGiftTux: 'deadwood-reblooms:tuxedo',
    robinGiftGown: 'deadwood-reblooms:gothic-gown',
    robinGiftKimono: 'deadwood-reblooms:robin-kimono',
    robinGiftChristmas: 'deadwood-reblooms:christmas'
  };

  public static style(npc: typeof C.npc.Robin): void {
    const male = npc.gender === 'm';
    npc.hair_fringe_type = 'framed';
    npc.hair_side_type = male ? 'messy' : 'ruffled';
    npc.hair_sides_length = male ? 200 : 600;
    npc.hair_fringe_length = male ? 0 : 600;
  }

  public static setOutfitRules(wardrobe: Wardrobe): void {
    void Robin.puffer(wardrobe);
    const habit = () => maplebirch.get('Romance')?.robin.temple.habit;
    temporary(wardrobe, 'Robin', () => habit() === 'initiate', 'deadwood-reblooms:initiate-robe', 'deadwood-reblooms:novice-habit');
    temporary(wardrobe, 'Robin', () => habit() === 'monk', 'deadwood-reblooms:monk-habit', 'deadwood-reblooms:long-nun-habit');
    maplebirch.tool.macro.before('robinroom', () => {
      if (V.halloween && !V.robin.halloween.firstRoomVisit && !(Time.monthDay === 31 && Time.hour >= 20)) T.robin_ghost_preview = true;
    });
    wardrobe.wear('Robin', '*', 'deadwood-reblooms:robin-ghost', {
      temporary: true,
      when: () => V.robin.halloween.costumeWorn === 'ghost' && (maplebirch.passage.title === 'Robin Trick Hall' || (T.robin_ghost_preview && V.robin.halloween.firstRoomVisit))
    });
    maplebirch.dynamic.State.add('gate', 'deadwood-reblooms-robin-wrap', {
      extra: { passage: ["Robin's Room Entrance"] },
      action: () => {
        T.robin_wrap = V.robin.christmas.invitedPcToUnwrap;
      }
    });
    wardrobe.wear('Robin', '*', 'deadwood-reblooms:robin-wrap', {
      temporary: true,
      when: () => T.robin_wrap && !V.robin.christmas.invitedPcToUnwrap
    });
    wardrobe.wear('Robin', '*', 'naked', {
      temporary: true,
      when: () => ['Robin Unwrap', 'Robin Unwrap Sex', 'Robin Unwrap Sex Finish'].includes(maplebirch.passage.title)
    });
    wardrobe.wear('Robin', 'englishPlay', 'deadwood-reblooms:robin-tree', {
      temporary: true,
      when: () => {
        const title = maplebirch.passage.title;
        return title === 'English Play Attend' || (title === 'English Play Watch' && V.englishPlayWatch === 4);
      }
    });
  }

  private static async puffer(wardrobe: Wardrobe): Promise<void> {
    const size = async (file: string) => {
      const src = await maplebirch.host.modLoader.resources.load(`img/clothes/upper/puffer/${file}.png`);
      if (!src) return;
      const image = new Image();
      image.src = src;
      return image.decode().then(
        () => `${image.naturalWidth}x${image.naturalHeight}`,
        () => undefined
      );
    };
    const [base, closed] = await Promise.all([size('full'), size('full-alt')]);
    if (closed && closed === base) return;
    const key = Robin.outfits.coldPuffer;
    const jacket = wardrobe.get(key)!;
    jacket.upper!.altposition = 'none';
    wardrobe.set(key, jacket);
  }

  public static dress(wardrobe: Wardrobe, clothes: Clothes): void {
    if (['initiate', 'nunnovice'].includes(clothes.upper!.variable!)) wardrobe.put(clothes, 'deadwood-reblooms:school-footwear');
    if (clothes.upper!.variable !== 'buttondown') clothes.upper!.notuck = 1;
  }
}
