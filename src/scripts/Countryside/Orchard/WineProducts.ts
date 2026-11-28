import terms from '../../../assets/countryside/orchard/winery.json';

export default function WineProducts(maplebirch: typeof window.maplebirch): void {
  const foodstuff = maplebirch.tool.patch.foodstuff;
  const products = () => {
    const chinese = maplebirch.Language === 'CN';
    for (const recipe of terms.recipes) {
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
  };
  products();
  maplebirch.on(':language', () => {
    products();
    foodstuff.apply();
  });
}
