export default function Kitchen(maplebirch: typeof window.maplebirch): void {
  const inventory = "maplebirch.get('Countryside').inventory";
  const ingredient = (key: string) =>
    `<<recipe_name ${key} "cap">> <<set _countryside_kitchen_stock to ${inventory}.ingredient(${key})>><span @class="_countryside_kitchen_stock > 0 ? 'gold' : 'red'">(<<print _countryside_kitchen_stock is Infinity ? '∞' : _countryside_kitchen_stock>>)</span>`;

  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Kitchen': [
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
