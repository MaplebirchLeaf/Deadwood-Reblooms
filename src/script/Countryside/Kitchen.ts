import foodstuff from '@/assets/Countryside/foodstuff.yaml';
import lessons from '@/assets/Countryside/lessons.json';
import wine from '@/assets/Countryside/orchard/winery.json';

const additions = wine.recipes.filter(recipe => !recipe.vanilla);
const products = new Set([...Object.keys(lessons), ...additions.map(recipe => recipe.product)]);

export default function Kitchen(core: typeof maplebirch): void {
  const catalog = core.tool.patch.foodstuff;
  const supermarket: Record<string, { amount: number }> = {};
  for (const [key, item] of Object.entries(core.yaml.load(foodstuff) as typeof catalog.data)) {
    if (catalog.add(key, item) && item.shop?.available_in?.includes('supermarket')) supermarket[key] = { amount: 0 };
  }
  // 原版在框架同步库存之前读取超市商品。只补物品条目，让原版按售价计算首次进货量。
  core.tool.macro.before('backComp', () => core.utils.fill(V, { foodstuff: supermarket }), ':storyinit');

  for (const recipe of additions) {
    const name = recipe.name[0].toLowerCase();
    const label = recipe.name[1];
    catalog.add(recipe.product, {
      name,
      singular: 'bottle of ' + name,
      plural: 'bottles of ' + name,
      cn: { name: label, singular: label, plural: label },
      icon: recipe.icon.replace('tending/', ''),
      category: 'ingredient',
      category_cn: '配料',
      kitchen_item_type_icon: 'recipe-ingredient.png',
      prop_folder: 'drink',
      shop: { sell_price: recipe.wholesale },
      food: { tags: ['drink', 'alcohol'], nutrition: { ...recipe.nutrition, portable: true } }
    });
  }

  core.tool.macro.before('wearProp', function () {
    const made = V.recipeMade;
    const gift = V.gift;
    let key = this.args[0];
    let suffix = '';
    if (Object.hasOwn(lessons, made) && key === V.phase2 && key === setup.foodstuff[made]?.name) key = made;
    else if (products.has(gift) && key === T.gift) {
      const item = setup.foodstuff[gift];
      const giftSuffix = item?.food?.handheld_gift ? ' gift' : '';
      if (item && key === item.name + giftSuffix) {
        key = gift;
        suffix = giftSuffix;
      }
    }
    if (typeof key === 'string') this.args[0] = (key === 'blueberry_porridge' ? 'porridge' : key) + suffix;
  });
  const inventory = "maplebirch.get('Countryside').inventory";
  const ingredient = (key: string) =>
    `<<recipe_name ${key} "cap">> <<set _countryside_kitchen_stock to ${inventory}.ingredient(${key})>><span @class="_countryside_kitchen_stock > 0 ? 'gold' : 'red'">(<<print _countryside_kitchen_stock is Infinity ? '∞' : _countryside_kitchen_stock>>)</span>`;

  core.tool.inject({
    widgetPassage: {
      'Widgets Kitchen': [
        {
          src: '<<case "turnip_soup">>',
          applybefore: Object.entries(lessons)
            .map(([key, [en, cn]]) => `<<case "${key}">><<lanSwitch "${en}" "${cn}">>`)
            .join(''),
          expected: 1
        },
        ...[1, 3].map(batches => ({
          src: `$_setupItem.recipe.ingredients.every(ingredient => $foodstuff[ingredientUsed(ingredient, $lastRecipeViewed)].amount gte ${batches} or _ingredientsSupplied?.includes(ingredientUsed(ingredient, $lastRecipeViewed)))`,
          to: `${inventory}.recipe($lastRecipeViewed, ${batches})`,
          expected: 1
        })),
        {
          srcmatch: /<<print \$_usedIngredient\.replace\([^\n]+>>\s*<<if _ingredientsSupplied\?\.includes\(\$_usedIngredient\)>>[\s\S]*?<<\/if>>/,
          to: ingredient('$_usedIngredient'),
          expected: 1
        },
        {
          srcmatch: /<<print \$_secondaryIngredients\.replace\([^\n]+>>\s*<<if _ingredientsSupplied\?\.includes\(\$_secondaryIngredients\)>>[\s\S]*?<<\/if>>/,
          to: `<<set _countryside_kitchen_alternative to ingredientUsed($_secondaryIngredients, $_recipe)>>${ingredient('_countryside_kitchen_alternative')}`,
          expected: 1
        },
        {
          src: '<<set $_amount to _args[1] or 1>>',
          applyafter: `<<set _countryside_kitchen_ingredients to ${inventory}.recipe(_args[0], $_amount)>><<if !_countryside_kitchen_ingredients>><<exit>><</if>>`,
          expected: 1
        },
        {
          srcmatch:
            /<<for \$_ingredient range setup\.foodstuff\[_args\[0\]\]\.recipe\.ingredients>>\s*<<if !_ingredientsSupplied\?\.includes\(\$_ingredient\) or !_ingredientsSupplied\?\.includes\(ingredientUsed\(\$_ingredient, _args\[0\]\)\)>>\s*<<set \$_ingredient to ingredientUsed\(\$_ingredient, _args\[0\]\)>>/,
          to: '<<for $_ingredient range _countryside_kitchen_ingredients>><<if !_ingredientsSupplied?.includes($_ingredient)>>',
          expected: 1
        }
      ]
    }
  });
}
