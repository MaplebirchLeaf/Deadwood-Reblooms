export default function Recipes(maplebirch: typeof window.maplebirch): void {
  const foodstuff = maplebirch.tool.patch.foodstuff;
  const add = () => {
    const chinese = maplebirch.Language === 'CN';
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
  };
  add();
  maplebirch.on(':language', () => {
    add();
    foodstuff.apply();
  });
}
