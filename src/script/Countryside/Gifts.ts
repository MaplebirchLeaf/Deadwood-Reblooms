export default function Gifts(core: typeof maplebirch): void {
  // 原版列表逐项勾选，默认会选到末尾。只在点过的菜有库存时选中它。
  core.tool.macro.after(
    'food_gift_list',
    function () {
      if (V.passage !== 'Avery Gifts Dinner List') return;
      const selected = this.output.querySelector<HTMLInputElement>('label .gold + input[type="radio"]');
      if (selected) {
        for (const radio of this.output.querySelectorAll<HTMLInputElement>('label input[type="radio"]')) radio.checked = radio === selected;
        V.gift = V.avery_mansion.food;
      }
    },
    ':storyinit'
  );

  // 两份偏爱的菜替代普通赠礼分支，沿用原版的扣料和后续选项。
  const favourite = (dish: string) => ({
    src: '<<elseif $gift is "valentines_chocolate"',
    applybefore: `<<elseif $gift is "${dish}">><<deadwood-reblooms-favourite-dish>>\n`,
    expected: 1
  });
  core.tool.inject({
    locationPassage: {
      'Alex Gifts': [favourite('gooseberry_fool')],
      'Whitney Gifts': [favourite('fishcakes')],
      'Avery Gifts 3': [
        {
          srcmatchgroup: /^[^\r\n]*<<recipe_name \$gift>>[^\r\n]*(?=\r?\n[ \t]*<<if \$daily\.averyIntroRecipe>>)/m,
          to: '<<if $gift is "fish_soup">><<deadwood-reblooms-favourite-dish>><<else>>$&<</if>>',
          expected: 1
        }
      ]
    }
  });
  core.tool.addTo('BeforeLinkZone', {
    widget: 'deadwood-reblooms-dish-comment',
    passage: ['Robin Gifts', 'Deadwood Reblooms Robin Temple Gift', 'Sydney Gifts', 'Kylar Gifts', 'Gwylan Gifts', 'Eden Gifts', 'Alex Gifts']
  });
}
