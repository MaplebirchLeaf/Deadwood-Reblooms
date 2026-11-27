const sluice = 'fishingDeadwoodSluice';

export default function Fishing(maplebirch: typeof window.maplebirch): void {
  const { fishing, foodstuff } = maplebirch.tool.patch;
  const products = () => {
    const chinese = maplebirch.Language === 'CN';
    const fish = chinese ? '丁鱥' : 'tench';
    const dish = chinese ? '葱烧丁鱥' : 'braised tench';
    fishing.add('tench', {
      minSize: 16,
      maxSize: 48,
      locations: { fishingMoor: 0.24 },
      preferredSeason: ['spring', 'summer'],
      preferredLocation: ['fishingMoor'],
      preferredBait: 'bait_worm',
      cookable: true,
      icon: 'fish/tench.png',
      foodstuff: { name: fish, singular: fish, plural: fish, prop_folder: 'ingredient', shop: { sell_price: 180 } }
    });
    foodstuff.add('braised_tench', {
      name: dish,
      singular: dish,
      plural: dish,
      icon: 'braised-tench.png',
      category: 'dish',
      kitchen_item_type_icon: 'recipe-food.png',
      prop_folder: 'food',
      shop: { sell_price: 250 },
      recipe: { recipe_name: dish, difficulty: 1, cook_minutes: 30, servings: 2, ingredients: ['tench', 'onion', 'vegetable_oil'] },
      food: { tags: [], handheld_gift: true, nutrition: { satiety: 34, hydration: 5, portable: true } }
    });
  };
  products();
  maplebirch.on(':language', () => {
    products();
    foodstuff.apply();
  });

  maplebirch.tool.onInit(() => {
    const fish = setup.fishing?.lootTables.fish;
    if (!fish?.tench) return;
    // 原版偏好季节影响尺寸，这里的权重让暖季的丁鱥也更容易咬钩。
    for (const [location, weight] of [
      ['fishingMoor', 0.24],
      [sluice, 0.45]
    ] as const) {
      Object.defineProperty(fish.tench.locations, location, {
        enumerable: true,
        configurable: true,
        get: () => (Time.season === 'spring' || Time.season === 'summer' ? weight * 2 : weight)
      });
    }
    Object.assign(fish.baitfish.locations, { [sluice]: 0.65 });
    setup.props.caught_tench = { folder: 'fish', armPosition: 'clutch' };

    const locationName = window.fishingLocationDisplayName;
    window.fishingLocationDisplayName = location => (location === sluice ? (maplebirch.Language === 'CN' ? '旧闸口' : 'Old Sluice') : locationName(location));
  });

  if (maplebirch.get('Countryside')) maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-farm-sluice-link', passage: 'Farmland' });
  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Journal': [
        {
          srcmatch: /<<set _fishingLocations to \[[^\r\n]+["']fishingMoor["']\]>>/,
          applyafter: `<<if maplebirch.get('Countryside') or $fishing.locationsFound.includes('${sluice}')>><<run _fishingLocations.push('${sluice}')>><</if>>`,
          expected: 1
        },
        {
          srcmatch: /<<elseif _location is ["']fishingMoor["']>>/,
          applybefore: `<<elseif _location is '${sluice}'>><<icon 'farm-sluice.png'>>`,
          expected: 1
        }
      ]
    }
  });
}
