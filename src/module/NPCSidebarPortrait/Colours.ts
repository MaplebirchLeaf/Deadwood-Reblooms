import type { Clothes } from './Wardrobe';

export function pool(weights: Record<string, number>): string[] {
  return Object.entries(weights).flatMap(([value, weight]) => Array<string>(weight).fill(value));
}

// 领饰沿用各自的色系。学院风和开衫水手服的绿色只提供橄榄绿。
const accents = {
  Kylar: pool({ green: 12, white: 5, pink: 2 }),
  Robin: ['teal'],
  Sydney: pool({ tangerine: 10, white: 5, blue: 1 }),
  Whitney: pool({ yellow: 12, gold: 8, white: 4 })
};
const preppy = {
  Kylar: pool({ olive: 6, white: 5, pink: 2 }),
  Robin: accents.Robin,
  Sydney: pool({ tangerine: 10, white: 5, 'navy blue': 2 }),
  Whitney: accents.Whitney
};
const sailor = {
  Kylar: accents.Kylar,
  Robin: accents.Robin,
  Sydney: ['tangerine', 'tangerine', 'white'],
  Whitney: accents.Whitney
};

const trunks = { blue: 6, teal: 4, black: 2, green: 1 };
const swimsuit = { white: 11, pink: 5, purple: 2, blue: 2, teal: 1 };
const greenTrunks = pool({ ...trunks, green: 12 });
const greenSuit = pool({ ...swimsuit, green: 12 });
const bikini = pool({ ...swimsuit, tangerine: 10, purple: 3, teal: 2, blue: 1, red: 1 });
export const swimColours: Record<string, Record<string, string[]>> = {
  Kylar: {
    schoolswimshorts: greenTrunks,
    schoolswimsuit: greenSuit,
    boardshorts: greenTrunks,
    bikini: greenSuit
  },
  Robin: {
    swimshirt: pool({ ...trunks, blue: 10, teal: 6 }),
    schoolswimsuit: pool({ ...swimsuit, blue: 10, teal: 6 }),
    schoolswimtop: pool({ blue: 10, teal: 6, pink: 5, purple: 2 })
  },
  Whitney: {
    schoolswimshorts: pool({ yellow: 12, white: 5 }),
    schoolswimsuit: pool({ yellow: 12, white: 11 })
  },
  Sydney: {
    swimshirt: pool({ ...trunks, tangerine: 10 }),
    schoolswimsuit: pool({ ...swimsuit, tangerine: 10 }),
    schoolswimtop: pool({ pink: 5, purple: 2, blue: 2, teal: 1 }),
    boardshorts: pool({ ...trunks, tangerine: 10 }),
    speedo: pool({ ...trunks, tangerine: 10, white: 3 }),
    bikini,
    microkini: bikini
  }
};

export function schoolColours(name: keyof typeof accents, clothes: Clothes, day: number): void {
  const upper = clothes.upper!;
  const lower = clothes.lower!;
  const random = maplebirch.get('DeadwoodReblooms')!.rand(`${name}:uniform:${upper.variable}:${day}`);
  if (name === 'Kylar' && lower.variable !== 'schooltrousers') lower.colour = 'white';
  if (name === 'Robin' && lower.variable !== 'serafuku_dress') {
    lower.colour = 'black';
    if (lower.variable === upper.variable) lower.accessory_colour = 'black';
  }
  switch (upper.variable) {
    case 'schoolshirt':
      upper.accessory_colour = random.pick(accents[name]);
      break;
    case 'serafuku':
      upper.accessory_colour = random.pick(sailor[name]);
      break;
    case 'serafuku_dress':
    case 'cardigan sailor uniform':
    case 'preppy skirt uniform':
    case 'preppy shorts uniform':
      upper.accessory_colour = random.pick(name === 'Kylar' && upper.variable === 'serafuku_dress' ? accents.Kylar : preppy[name]);
      if (name === 'Whitney') lower.accessory_colour = lower.colour;
      else if (name === 'Kylar' || lower.variable === 'serafuku_dress') lower.accessory_colour = upper.accessory_colour;
      break;
    case 'schoolvest':
    case 'cable knit jumper with shirt':
    case 'blazer and hoodie':
      if (name === 'Kylar') upper.colour = 'green';
      if (name === 'Whitney') upper.colour = 'yellow';
      if (name === 'Robin') upper.colour = 'teal';
      break;
    case 'polo with jumper':
      if (name === 'Kylar') upper.colour = 'forest green';
      if (name === 'Whitney') upper.accessory_colour = 'gold';
      if (name === 'Robin') upper.colour = 'teal';
  }
}

interface Colours {
  main: string;
  trim?: string;
  lower?: string;
  under?: string;
  feet?: string;
}

const pair = (main: string, trim?: string) => ({ main, trim, lower: main });
const suit = [pair('black', 'white'), pair('navy blue', 'white'), pair('grey', 'light blue')];
const evening = [pair('black'), pair('wine')];

export const palettes: Record<string, Colours[]> = {
  'deadwood-reblooms:robin-shorts': [
    { main: 'teal', lower: 'black' },
    { main: 'blue', lower: 'black' },
    { main: 'white', lower: 'teal' }
  ],
  'deadwood-reblooms:robin-sundress': [pair('teal'), pair('white')],
  'deadwood-reblooms:kylar-sundress': [pair('green'), pair('white')],
  'deadwood-reblooms:whitney-leather': [
    { main: 'yellow', lower: 'denim' },
    { main: 'gold', lower: 'black' },
    { main: 'white', lower: 'light blue' }
  ],
  'deadwood-reblooms:whitney-hoodie': [pair('gold', 'white'), pair('white', 'yellow')],
  'deadwood-reblooms:robin-puffer': [{ main: 'teal' }, { main: 'blue' }, { main: 'white' }],
  'deadwood-reblooms:robin-hoodie': [pair('teal', 'white'), { main: 'light blue', trim: 'white', lower: 'grey' }, { main: 'white', trim: 'teal', lower: 'black' }],
  'deadwood-reblooms:robin-kimono': [pair('teal', 'white'), pair('white', 'teal'), pair('white', 'white')],
  'deadwood-reblooms:suit-and-tie': suit,
  'deadwood-reblooms:skirt-suit-and-tie': suit,
  'deadwood-reblooms:split-evening-gown': [...evening, pair('navy blue')],
  'deadwood-reblooms:feathered-dress': evening,
  'deadwood-reblooms:avery-nightgown': ['black', 'wine', 'navy blue', 'white'].map(main => ({ ...pair(main), feet: main === 'white' ? 'white' : 'black' })),
  'deadwood-reblooms:briar-gown': ['red', 'black', 'purple'].map(main => ({ ...pair(main), under: main })),
  'deadwood-reblooms:doren-waistcoat': [
    { main: 'navy blue', trim: 'white', feet: 'brown' },
    { main: 'wine', trim: 'white', feet: 'black' },
    { main: 'grey', trim: 'light blue', feet: 'black' },
    { main: 'brown', trim: 'white', feet: 'brown' }
  ],
  'deadwood-reblooms:doren-blouse': [
    { main: 'white', trim: 'navy blue' },
    { main: 'navy blue', trim: 'white' },
    { main: 'wine', trim: 'white' },
    { main: 'brown', trim: 'white' }
  ],
  'deadwood-reblooms:doren-polo-jumper': [{ main: 'navy blue' }, { main: 'forest green' }, { main: 'wine' }],
  'deadwood-reblooms:niki-coat': [
    { main: 'black', trim: 'silver', lower: 'grey' },
    { main: 'khaki', trim: 'bronze', lower: 'black' },
    { main: 'grey', trim: 'silver', lower: 'blue steel' },
    { main: 'brown', trim: 'bronze', lower: 'sand' }
  ],
  'deadwood-reblooms:sam-cardigan': [
    { main: 'teal', trim: 'white' },
    { main: 'olive', trim: 'sand' },
    { main: 'wine', trim: 'light brown' }
  ],
  'deadwood-reblooms:sirris-sleeveless': [{ main: 'teal' }, { main: 'black' }, { main: 'white' }],
  'deadwood-reblooms:winter-teacher': [pair('black', 'grey'), pair('navy blue', 'grey'), pair('forest green', 'brown'), pair('russet', 'brown')]
};
