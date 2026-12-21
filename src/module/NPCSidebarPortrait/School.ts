import { pool, schoolColours } from './Colours';
import type { Clothes, Wardrobe } from './Wardrobe';

function rotation(boys: string[], girls: string[]) {
  return (name: string, gender: string, day: number): string => {
    const random = maplebirch.get('DeadwoodReblooms')!.rand(`${name}:school:${gender}:${day}`);
    return 'deadwood-reblooms:school-' + random.pick(gender === 'm' ? boys : girls);
  };
}

const trousers = { 'vest-trousers': 5, trousers: 5, 'cable-trousers': 3, 'polo-trousers': 2, blazer: 2 };
const skirts = { 'vest-skirt': 5, skirt: 5, 'preppy-skirt': 3, 'sailor-dress': 1, sailor: 1, 'sailor-cardigan': 1 };
const boys = pool({ ...trousers, 'preppy-shorts': 2 });
const girls = { ...skirts, 'cable-skirt': 3, 'polo-skirt': 2 };
export const uniform = rotation(boys, pool(girls));
export const blazerUniform = rotation(boys, pool({ ...girls, 'blazer-skirt': 2 }));
const robinTrousers = pool(trousers);
export const robinUniform = rotation(robinTrousers, pool(skirts));
export const robinLongUniform = rotation(robinTrousers, pool({ 'vest-long-skirt': 5, 'long-skirt': 5, 'cable-long-skirt': 3 }));

export function dressUniform(wardrobe: Wardrobe, clothes: Clothes, name: string, key: string, gender: string, day: number): void {
  // 悉尼在店里也会穿校服，书包由出场场景决定。
  if (name === 'Robin' || name === 'Kylar' || name === 'Whitney') {
    wardrobe.put(clothes, 'deadwood-reblooms:' + name.toLowerCase() + '-school');
    if (name !== 'Robin' && key === 'deadwood-reblooms:school-vest-skirt') wardrobe.put(clothes, 'deadwood-reblooms:school-sailor', 'lower');
    if (name === 'Whitney') {
      if (key === 'deadwood-reblooms:school-blazer-skirt') wardrobe.put(clothes, 'deadwood-reblooms:school-long-skirt', 'lower');
      if (gender === 'f') clothes.lower!.colour = 'teal';
    }
    schoolColours(name, clothes, day);
  }
  if (name === 'Sydney' || name === 'Whitney') {
    const upper = clothes.upper!;
    if (setup.clothes.upper[clothesIndex('upper', upper)].altsleeve != null) upper.altsleeve = 'alt';
  }
  wardrobe.put(clothes, 'deadwood-reblooms:school-footwear');
}

export function englishPlay(wardrobe: Wardrobe, name: 'Kylar' | 'Sydney'): void {
  for (const role of [name === 'Kylar' ? 'Taylor' : 'Cass', 'Sterling']) {
    wardrobe.wear(name, '*', 'deadwood-reblooms:play-' + role.toLowerCase(), {
      temporary: true,
      when: () => {
        if (V.englishPlayRoles?.[name] !== role) return false;
        const title = maplebirch.passage.title;
        if (name === 'Kylar' && (V.englishPlayKylarReplace || V.englishPlayKylarLeave)) return false;
        if (title === 'English Play Watch') return name === 'Sydney' && V.englishPlayWatch === 2 && V.englishPlayRoles.Player === 'none';
        return title === `English Play ${name} Talk` || title === `English Play ${name} Talk 2` || /^English Play (?:Act |Curtain Call)/.test(title);
      }
    });
  }
}
