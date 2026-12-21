import { englishPlay, blazerUniform } from '../School';
import { formal, temporary, type Clothes, type Wardrobe } from '../Wardrobe';

const hoodies = ['deadwood-reblooms:kylar-hoodie', 'deadwood-reblooms:kylar-monster', 'deadwood-reblooms:kylar-oversized'];
const femaleHoodies = [...hoodies, 'deadwood-reblooms:kylar-hoodie-dress'];
const shorts = 'deadwood-reblooms:kylar-shorts';
const sundress = 'deadwood-reblooms:kylar-sundress';

export default class Kylar {
  public static readonly tucked = [true, false] as const;

  public static readonly outfits = {
    get maleSchool() {
      return blazerUniform('Kylar', 'm', Time.days);
    },
    get femaleSchool() {
      return blazerUniform('Kylar', 'f', Time.days);
    },
    get maleDefault() {
      return Kylar.daily('Kylar', 'm', Time.days);
    },
    get femaleDefault() {
      return Kylar.daily('Kylar', 'f', Time.days);
    },
    get coldHoodie() {
      return Kylar.daily('Kylar', C.npc.Kylar.pronoun, Time.days);
    },
    maleTown1: shorts,
    maleWarm1: shorts,
    femaleTown1: sundress,
    femaleWarm1: sundress,
    maleSchoolSwim: 'deadwood-reblooms:swim-school-shorts',
    femaleSchoolSwim: 'deadwood-reblooms:swim-school-suit',
    ...formal,
    femaleFormal2: 'deadwood-reblooms:ballgown',
    neutralFormal: 'deadwood-reblooms:breeches',
    vintageMale: 'deadwood-reblooms:vintage-pantsuit',
    vintageFemale: 'deadwood-reblooms:vintage-skirtsuit',
    maleFormalRare: 'deadwood-reblooms:gothic-suit',
    femaleFormalRare: 'deadwood-reblooms:gothic-gown',
    maleSwim1: 'deadwood-reblooms:swim-board-shorts',
    maleSwim2: 'deadwood-reblooms:swim-board-shorts',
    femaleSwim1: 'deadwood-reblooms:swim-bikini',
    femaleSwim2: 'deadwood-reblooms:swim-microkini',
    neutralSwim: 'deadwood-reblooms:swim-shirt',
    prisonJumpsuit: 'deadwood-reblooms:prison-jumpsuit'
  };

  public static daily(name: string, gender: string, day: number): string {
    return maplebirch
      .get('DeadwoodReblooms')!
      .rand(`${name}:hoodie:${day}`)
      .pick(gender === 'm' ? hoodies : femaleHoodies)!;
  }

  public static style(npc: typeof C.npc.Kylar): void {
    npc.hair_fringe_type = 'framed';
    npc.hair_side_type = 'ruffled';
    npc.hair_sides_length = npc.gender === 'm' ? 400 : 800;
    npc.hair_fringe_length = npc.gender === 'm' ? 200 : 400;
  }

  public static register(wardrobe: Wardrobe): void {
    englishPlay(wardrobe, 'Kylar');
    maplebirch.tool.macro.before('halloweenkylar', () => {
      T.deadwood_reblooms_kylar_halloween = true;
    });
    const gothic = () => {
      const title = maplebirch.passage.title;
      if (T.deadwood_reblooms_kylar_halloween || title.startsWith('Kylar Halloween')) return true;
      return /^Kylar Abduction Stockholm (?:Dress$|[4-8]|Tease 2|Ignore|Refuse|Agree|Leave|Suggest|Tell|Kiss|End)/.test(title);
    };
    temporary(wardrobe, 'Kylar', gothic, Kylar.outfits.maleFormalRare, Kylar.outfits.femaleFormalRare);
    temporary(wardrobe, 'Kylar', () => /^Kylar Basement (?:4|Protest|Silent|Police)\b/.test(maplebirch.passage.title), 'deadwood-reblooms:kylar-wedding-suit', 'deadwood-reblooms:kylar-wedding-dress');
    wardrobe.wear('Kylar', '*', 'deadwood-reblooms:christmas', { temporary: true, when: () => maplebirch.passage.title.startsWith('Kylar Christmas') });
    wardrobe.wear('Kylar', '*', Kylar.outfits.prisonJumpsuit, { temporary: true, when: () => C.npc.Kylar.state === 'prison' || maplebirch.passage.title.startsWith('Prison Kylar Escape') });
  }

  public static dress(wardrobe: Wardrobe, clothes: Clothes, key: string, gender: string): void {
    if (key !== Kylar.outfits.neutralFormal) clothes.upper!.notuck = 1;
    if (key === Kylar.outfits.femaleFormalRare) {
      clothes.upper!.colour = clothes.lower!.colour = 'green';
      clothes.head!.accessory_colour = clothes.feet!.accessory_colour = 'green';
      clothes.neck!.accessory_colour = 'olive';
    }
    if (key === Kylar.outfits.prisonJumpsuit) {
      wardrobe.put(clothes, 'deadwood-reblooms:kylar-cuffs');
      return;
    }
    if (gender === 'f' && clothes.head!.name === 'naked' && !key.startsWith('deadwood-reblooms:swim-') && !key.startsWith('deadwood-reblooms:play-'))
      wardrobe.put(clothes, 'deadwood-reblooms:white-hairpin');
  }
}
