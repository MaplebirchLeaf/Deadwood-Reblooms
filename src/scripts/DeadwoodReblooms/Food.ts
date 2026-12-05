import wine from '../../assets/countryside/orchard/winery.json';

const recipes = new Set(['quince_jam', 'onion_oatcake', 'braised_tench', 'sardine_toast', 'tomato_gurnard']);
const isModFood = (key: unknown): key is string => typeof key === 'string' && (key.startsWith('deadwood_reblooms_') || recipes.has(key));
const propNames = new Map([
  ['deadwood_reblooms_blueberry_porridge', 'porridge'],
  ['sardine', 'caught_sardine'],
  ['gurnard', 'caught_gurnard']
]);

export default class Food {
  public static init(core: typeof maplebirch): void {
    for (const recipe of wine.recipes) {
      const name = 'orchard ' + recipe.name[0].toLowerCase();
      const label = '果园' + recipe.name[1];
      core.tool.patch.foodstuff.add(recipe.product, {
        name,
        singular: 'bottle of ' + name,
        plural: 'bottles of ' + name,
        cn: { name: label, singular: label, plural: label },
        icon: recipe.icon.replace('tending/', ''),
        category: 'ingredient',
        kitchen_item_type_icon: 'recipe-ingredient.png',
        prop_folder: 'drink',
        shop: { sell_price: recipe.wholesale },
        food: { tags: ['drink', 'alcohol'], nutrition: { ...recipe.nutrition, portable: true } }
      });
    }

    core.tool.wrap('wearProp', function (next) {
      const made = V.recipeMade;
      const gift = V.gift;
      let key = this.args[0];
      let suffix = '';
      if (isModFood(made) && key === V.phase2 && key === setup.foodstuff[made]?.name) key = made;
      else if (isModFood(gift) && key === T.gift) {
        const item = setup.foodstuff[gift];
        const giftSuffix = item?.food?.handheld_gift ? ' gift' : '';
        if (item && key === item.name + giftSuffix) {
          key = gift;
          suffix = giftSuffix;
        }
      }
      if (typeof key === 'string') this.args[0] = (propNames.get(key) ?? key) + suffix;
      return next();
    });
  }
}
