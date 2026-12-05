import wine from '../../assets/countryside/orchard/winery.json';

/** 原版厨房、库存和手持礼物共用目录，停用某项玩法也能用完已有食物。 */
export default class Food {
  public static init(core: typeof maplebirch): void {
    this.catalog(core);
    core.on(':language', () => {
      this.catalog(core);
      core.tool.patch.foodstuff.apply();
    });

    // 原版送礼把菜名传给 wearProp，模组的手持图按食物 ID 命名。
    core.tool.wrap('wearProp', function (next) {
      const gift = V.gift;
      if (typeof gift === 'string' && (gift === 'onion_oatcake' || gift === 'braised_tench' || gift.startsWith('deadwood_reblooms_'))) {
        const item = setup.foodstuff[gift];
        const suffix = item?.food?.handheld_gift ? ' gift' : '';
        if (item && this.args[0] === T.gift && T.gift === item.name + suffix) this.args[0] = gift + suffix;
      }
      return next();
    });
  }

  private static catalog(core: typeof maplebirch): void {
    const { fishing, foodstuff } = core.tool.patch;
    const chinese = core.Language === 'CN';
    const blueberry = chinese ? '蓝莓' : 'blueberry';
    foodstuff.add('deadwood_reblooms_blueberry', {
      name: blueberry,
      singular: blueberry,
      plural: chinese ? blueberry : 'blueberries',
      icon: 'deadwood-reblooms-blueberry.png',
      category: 'fruit',
      kitchen_item_type_icon: 'recipe-fruit.png',
      prop_folder: 'tending',
      shop: { sell_price: 65, available_in: ['supermarket'], stall_size: 'small' },
      is_fishing_bait: true,
      food: { tags: [], nutrition: { satiety: 3, hydration: 5, portable: true } }
    });
    const fruit = chinese ? '榅桲' : 'quince';
    const jam = chinese ? '榅桲果酱' : 'quince jam';
    foodstuff.add('quince', {
      name: fruit,
      singular: fruit,
      plural: chinese ? '榅桲' : 'quinces',
      icon: 'quince.png',
      category: 'fruit',
      kitchen_item_type_icon: 'recipe-fruit.png',
      prop_folder: 'tending',
      shop: { sell_price: 90 }
    });
    foodstuff.add('quince_jam', {
      name: jam,
      singular: chinese ? '榅桲果酱' : 'jar of quince jam',
      plural: chinese ? '罐榅桲果酱' : 'jars of quince jam',
      icon: 'quince-jam.png',
      category: 'ingredient',
      prop_folder: 'ingredient',
      shop: { sell_price: 230 },
      recipe: {
        recipe_name: jam,
        difficulty: 1,
        cook_minutes: 14,
        servings: 2,
        ingredients: ['quince', 'sugar'],
        ingredient_alternatives: { normal: { sugar: ['honey'] } }
      },
      food: { tags: [], nutrition: { satiety: 8, hydration: -1, portable: true } }
    });

    const apricot = chinese ? '杏子' : 'apricot';
    const juice = chinese ? '杏汁' : 'apricot juice';
    foodstuff.add('deadwood_reblooms_apricot', {
      name: apricot,
      singular: apricot,
      plural: chinese ? apricot : 'apricots',
      icon: 'apricot.png',
      category: 'fruit',
      kitchen_item_type_icon: 'recipe-fruit.png',
      prop_folder: 'tending',
      shop: { sell_price: 75 },
      food: { tags: [], nutrition: { satiety: 8, hydration: 11, portable: true } }
    });
    foodstuff.add('deadwood_reblooms_apricot_juice', {
      name: juice,
      singular: chinese ? juice : 'glass of apricot juice',
      plural: chinese ? juice : 'glasses of apricot juice',
      icon: 'apricot-juice.png',
      category: 'dish',
      kitchen_item_type_icon: 'recipe-food.png',
      prop_folder: 'drink',
      shop: { sell_price: 150 },
      recipe: { recipe_name: juice, difficulty: 1, cook_minutes: 15, servings: 1, ingredients: ['deadwood_reblooms_apricot', 'sugar'] },
      food: { tags: ['drink'], nutrition: { satiety: 5, hydration: 34, portable: true } }
    });

    for (const recipe of wine.recipes) {
      const englishName = 'orchard ' + recipe.name[0].toLowerCase();
      const chineseName = '果园' + recipe.name[1];
      foodstuff.add(recipe.product, {
        name: englishName,
        singular: chinese ? chineseName : 'bottle of ' + englishName,
        plural: chinese ? chineseName : 'bottles of ' + englishName,
        icon: recipe.icon.replace('tending/', ''),
        category: 'dish',
        kitchen_item_type_icon: 'recipe-food.png',
        prop_folder: 'drink',
        shop: { sell_price: recipe.wholesale },
        food: { tags: ['drink', 'alcohol'], nutrition: recipe.nutrition }
      });
    }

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

    const name = chinese ? '洋葱燕麦饼' : 'onion oatcake';
    const plural = chinese ? name : 'onion oatcakes';
    foodstuff.add('onion_oatcake', {
      name,
      singular: name,
      plural,
      icon: 'onion-oatcake.png',
      category: 'dish',
      kitchen_item_type_icon: 'recipe-food.png',
      prop_folder: 'food',
      shop: { sell_price: 140 },
      recipe: {
        recipe_name: plural,
        difficulty: 1,
        cook_minutes: 25,
        servings: 4,
        ingredients: ['oats', 'flour', 'onion', 'vegetable_oil', 'bottle_of_milk']
      },
      food: { tags: ['vegetarian'], handheld_gift: true, nutrition: { satiety: 24, hydration: -2, portable: true } }
    });
  }
}
