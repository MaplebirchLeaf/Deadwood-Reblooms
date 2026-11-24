export default function Quince(maplebirch: typeof window.maplebirch): void {
  const foodstuff = maplebirch.tool.patch.foodstuff;
  const products = () => {
    const chinese = maplebirch.Language === 'CN';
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
  };
  products();
  maplebirch.on(':language', () => {
    products();
    foodstuff.apply();
  });
}
