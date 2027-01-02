import type { MaplebirchCore } from '@scml-dol-maplebirch/types';
import { palettes, swimColours } from './Colours';
import { dressUniform } from './School';

export type Wardrobe = MaplebirchCore['npc']['Clothes']['wardrobe'];

export type Clothes = ReturnType<Wardrobe['worn']>;

export interface Portrait {
  readonly outfits: Record<string, string>;
  readonly gownColour?: string;
  readonly tucked?: readonly [boolean, boolean];
  style(npc: (typeof C.npc)[string], outfit?: string): void;
  init?(): void;
  dress?(wardrobe: Wardrobe, clothes: Clothes, key: string, gender: string, day: number): void;
  setOutfitRules?(wardrobe: Wardrobe): void;
}

const outdoors = new Set(['park', 'beach', 'forest', 'garden', 'hunting', 'firewood', 'woodland', 'pillory', 'moor', 'street', 'docks']);
const trousers = new Set([
  'trousers',
  'straight leg trousers',
  'wide leg trousers',
  'jeans',
  'khakis',
  'slacks',
  'vintage pants',
  'suit trousers',
  'tuxedo trousers',
  'gothic trousers',
  'rose wedding suit trousers'
]);
const festiveDresses = ['deadwood-reblooms:christmas-dress', 'deadwood-reblooms:jingle-dress', 'deadwood-reblooms:jingle-sleeveless'];
const swimwear = 'deadwood-reblooms:swim-';
export const formal = {
  maleFormal1: 'deadwood-reblooms:tuxedo',
  femaleFormal1: 'deadwood-reblooms:evening-gown'
};
const heelColours: Record<string, string> = { 'navy blue': 'blue', wine: 'red', 'light pink': 'pink', lilac: 'purple' };
const basics = {
  naked: 'naked',
  maleDefault: 'deadwood-reblooms:shirt-trousers',
  femaleDefault: 'deadwood-reblooms:shirt-skirt',
  maleUndies: 'deadwood-reblooms:male-underwear',
  femaleUndies: 'deadwood-reblooms:female-underwear'
};

export function temporary(wardrobe: Wardrobe, name: string, when: () => boolean, male: string, female: string): void {
  wardrobe.wear(name, '*', male, { when: () => C.npc[name].pronoun === 'm' && when(), temporary: true });
  wardrobe.wear(name, '*', female, { when: () => C.npc[name].pronoun === 'f' && when(), temporary: true });
}

export function setupWardrobe(core: MaplebirchCore, name: string, portrait: Portrait): void {
  const { wardrobe } = core.npc.Clothes;
  const { outfits } = portrait;
  wardrobe.bySet(name, basics, outfits);
  portrait.setOutfitRules?.(wardrobe);
  wardrobe.base(name, (clothes, { key }) => base(wardrobe, clothes, outfits, key, C.npc[name].pronoun));
  wardrobe.wet(name, ({ location }) => (Weather.precipitation === 'rain' && !V.replayScene && C.npc[name].state === 'active' && outdoors.has(location) ? 'damp' : 'dry'));
  wardrobe.modify(name, (clothes, { key }) => dress(core, name, portrait, clothes, key, Time.days, C.npc[name].pronoun));
}

export function base(wardrobe: Wardrobe, clothes: Clothes, outfits: Portrait['outfits'], key: string, gender: string): void {
  if (
    key === 'naked' ||
    key === 'deadwood-reblooms:towel' ||
    key === 'deadwood-reblooms:avery-bathrobe' ||
    key === 'deadwood-reblooms:robin-wrap' ||
    key.startsWith(swimwear) ||
    key.startsWith('deadwood-reblooms:ivory-') ||
    key === outfits.dance
  )
    return;
  const set = gender === 'm' ? 'maleUndies' : 'femaleUndies';
  wardrobe.put(clothes, outfits[set] ?? basics[set]);
}

export function dress(core: MaplebirchCore, name: string, portrait: Portrait, clothes: Clothes, key: string, day: number, gender: string): void {
  const { wardrobe } = core.npc.Clothes;
  const { outfits } = portrait;
  if (key === 'deadwood-reblooms:christmas') {
    if (gender === 'm') wardrobe.put(clothes, 'deadwood-reblooms:christmas-shirt');
    else {
      const random = core.get('DeadwoodReblooms')!.rand(`${name}:christmas:${day}`);
      wardrobe.put(clothes, random.pick(festiveDresses)!);
      if (name === 'Robin' && random.unit() < 0.5) wardrobe.put(clothes, 'deadwood-reblooms:robin-snowman');
    }
  }
  portrait.dress?.(wardrobe, clothes, key, gender, day);
  if (key.startsWith('deadwood-reblooms:school-')) return dressUniform(wardrobe, clothes, name, key, gender, day);
  // 戏服沿用原版指定的鞋袜，只给未指定的部位选色。
  if (key.startsWith('deadwood-reblooms:play-')) {
    const random = core.get('DeadwoodReblooms')!.rand(`${name}:${key}:${day}`);
    for (const slot of ['upper', 'legs'] as const) {
      const part = clothes[slot]!;
      if (part.name === 'naked') continue;
      const item = setup.clothes[slot][clothesIndex(slot, part)];
      if (!part.colour) part.colour = random.pick(item.colour_options.filter((c: string) => c !== 'custom'));
      if (!part.accessory_colour) part.accessory_colour = random.pick(item.accessory_colour_options.filter((c: string) => c !== 'custom'));
    }
    return;
  }
  if (clothes.legs?.name === 'naked') {
    const shoes = clothes.feet?.name;
    if (shoes === 'work boots' || shoes === 'combat boots' || shoes === 'pirate cuff boots') wardrobe.put(clothes, 'deadwood-reblooms:boot-socks');
    else if (shoes === 'trainers' || shoes === 'high top trainers') wardrobe.put(clothes, 'deadwood-reblooms:trainer-socks');
    else if (trousers.has(clothes.lower!.name!)) wardrobe.put(clothes, 'deadwood-reblooms:elegant-socks');
  }

  const swim = key.startsWith(swimwear);
  const track = key === 'deadwood-reblooms:tracksuit';
  const gown = key === formal.femaleFormal1;
  const palette = palettes[key];
  if (!palette && !swim && !track && !gown && key !== outfits.dance && key !== 'deadwood-reblooms:pyjamas') return;
  const random = core.get('DeadwoodReblooms')!.rand(`${name}:${key}:${day}`);
  if (palette) {
    const { main, trim, lower, under, feet } = random.pick(palette)!;
    clothes.upper!.colour = main;
    if (trim) clothes.upper!.accessory_colour = trim;
    if (lower) clothes.lower!.colour = lower;
    if (under) clothes.under_upper!.colour = under;
    if (feet) clothes.feet!.colour = feet;
    if (key === 'deadwood-reblooms:split-evening-gown') clothes.lower!.accessory_colour = main;
    return;
  }
  const diving = key === outfits.divingSuit;
  if (key === 'deadwood-reblooms:swim-school-suit' && swimColours[name]?.schoolswimtop && random.unit() < 0.75) wardrobe.put(clothes, 'deadwood-reblooms:swim-school-two-piece');
  const parts = (['upper', 'lower', 'under_upper', 'under_lower'] as const).filter(slot => clothes[slot]!.name !== 'naked' && !clothes[slot]!.colour);
  const slot = parts[0];
  if (!slot) return;
  const item = setup.clothes[slot][clothesIndex(slot, clothes[slot]!)];
  const colours: string[] = diving ? ['black', 'white'] : (swim && swimColours[name]?.[item.variable]) || item.colour_options;
  const colour = (gown && portrait.gownColour) || random.pick(colours.filter(c => c !== 'custom'))!;
  for (const slot of parts) clothes[slot]!.colour = colour;
  if (diving) {
    const trim = random.pick<string>(item.accessory_colour_options.filter((c: string) => c !== 'custom' && c !== colour));
    clothes.face!.colour = colour;
    clothes.upper!.accessory_colour = clothes.face!.accessory_colour = clothes.feet!.colour = trim;
  } else if (gown) {
    clothes.lower!.accessory_colour = colour;
    clothes.feet!.colour = heelColours[colour] ?? colour;
  } else if (track) {
    const trim = colour === 'white' ? 'black' : 'white';
    clothes.upper!.accessory_colour = clothes.lower!.accessory_colour = trim;
  } else if (!swim) clothes.feet!.colour = colour;
}
