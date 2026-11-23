export default function Nutrition(maplebirch: typeof window.maplebirch): void {
  const meals = maplebirch.get('Resolve')!.nutrition;
  maplebirch.tool.onInit(() => meals.init());
  maplebirch.on(':passagerender', () => meals.replayInventory());
  maplebirch.tool.addTo('StatusBar', 'deadwood-reblooms-nutrition-status');
  maplebirch.tool.addTo('MobileStats', 'deadwood-reblooms-nutrition-mobile');

  const numberFormat = { roundingMode: 'trunc', notation: 'compact' } as const;
  const amount = new Intl.NumberFormat('en-gb', numberFormat);
  // 原版日志阻止点击冒泡到遮罩，从捕获阶段接住产品格的点击。
  document.addEventListener('click', selectProduct, true);

  function selectProduct(event: MouseEvent): void {
    if (!(event.target instanceof Element)) return;
    const tile = event.target.closest<HTMLButtonElement>('#journalInv button.deadwood-reblooms-nutrition-product');
    if (!tile) return;
    const key = tile.dataset.product;
    const grid = tile.parentElement;
    if (!key || !grid || !meals.canEat || !meals.portable(key)) return;

    const previous = grid.querySelector('button.deadwood-reblooms-nutrition-product.selected');
    previous?.classList.remove('selected');
    previous?.setAttribute('aria-expanded', 'false');
    grid.closest('details')?.querySelector('.deadwood-reblooms-nutrition-product-details')?.remove();
    if (previous === tile) return;

    // 详情贴在所选格的整行下面，避免拆开这一排图标。
    let last: HTMLElement = tile;
    const rowTop = tile.offsetTop;
    while (last.nextElementSibling instanceof HTMLElement && last.nextElementSibling.offsetTop === rowTop) last = last.nextElementSibling;
    const details = document.createElement('div');
    details.className = 'itemInventory itemDetails deadwood-reblooms-nutrition-product-details';
    new maplebirch.SugarCube.Wikifier(details, `<<deadwood-reblooms-nutrition-product-details ${JSON.stringify(key)}>>`);
    // 选在最后一排时，把详情接在格子外，保留原版少量物品时的列宽。
    (last.nextElementSibling ? last : grid).after(details);
    tile.classList.add('selected');
    tile.setAttribute('aria-expanded', 'true');
    details.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    details.querySelector('a.deadwood-reblooms-nutrition-consume')?.addEventListener(
      'click',
      event => {
        event.preventDefault();
        const eaten = meals.consume(key);
        details.remove();
        tile.classList.remove('selected');
        tile.setAttribute('aria-expanded', 'false');
        if (!eaten) return;

        const remaining = V.foodstuff[key].amount;
        if (remaining < 1) tile.remove();
        else {
          const item = setup.foodstuff[key];
          tile.querySelector('span[data-amount]')!.textContent = amount.format(remaining);
          tile.setAttribute('tooltip', `<span class="green">${remaining}</span> ${remaining === 1 ? item.singular : item.plural}`);
          tile.setAttribute('aria-label', `${meals.name(key)} × ${remaining}`);
          tile.focus({ preventScroll: true });
        }
        maplebirch.SugarCube.UIBar.update();
      },
      { once: true }
    );
  }

  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Journal': [
        {
          // 原版每次展开日志都会登记此监听，重复打开会重绘同一产品列表多次。
          src: 'jQuery(document).on("change", "#listbox--invdisplay", function (e) {',
          to: 'jQuery(document).off("change.deadwoodProducts", "#listbox--invdisplay").on("change.deadwoodProducts", "#listbox--invdisplay", function (e) {\n\t\t\t\tthis.closest("details")?.querySelector(".deadwood-reblooms-nutrition-product-details")?.remove();',
          expected: 1
        },
        {
          src: '<<set $_filter to _args[0] || "all">>',
          applyafter: '\n\t<<set _journal_meals to maplebirch.get("Resolve")?.nutrition, _journal_can_eat to _journal_meals?.canEat>>',
          expected: 1
        },
        {
          srcmatch: /<div class="item" @tooltip="_tooltip">\s*<<foodstufficon _foodstuffKey>>\s*<hr>\s*<<= _amount>>\s*<\/div>/,
          to: '<<if _journal_can_eat and _journal_meals.portable(_foodstuffKey)>><<deadwood-reblooms-nutrition-product _foodstuffKey _tooltip _amount>><<else>>$&<</if>>',
          expected: 1
        }
      ],
      'School Vending Machine Widget': [
        {
          srcmatch:
            /<<link \[\[(?:Run for the school halls|Go to your history lesson \(0:01\)|Follow Kylar to the courtyard \(0:03\)|Go to the library \(0:02\)|Stay in the canteen)\|[^\]\n]+\]\]>>(?=<<endevent>>)/g,
          applyafter: '<<if _deadwood_school_meal>><<deadwood-reblooms-nutrition-lunch>><</if>>',
          expected: 5
        }
      ],
      'Cafe Exhibitionism Legs Part Widgets': [
        {
          src: '<<widget "CafeExhibitionismLegsPartNormalTerminate">>\n\t<<link [[Next|Ocean Breeze]]>>',
          applyafter: '<<deadwood-reblooms-nutrition-cafe-meal $phase>>',
          expected: 1
        }
      ]
    },
    locationPassage: {
      Canteen: [
        {
          // 有独立用餐耗时的同伴午餐仍沿用原版选择，普通午餐等原版事件结果。
          srcmatch: /\|Canteen (?:Lunch (?:Robin(?: CD 1)?|Kylar|Sydney)|Robin Whitney)\]\]>>[^\n]*?<<pass (?:10|15|20)>>[^\n]*?<<set \$daily\.school\.lunchEaten to 1>>/g,
          applyafter: '<<deadwood-reblooms-nutrition-lunch>>',
          expected: 6
        },
        { srcmatch: /\|Canteen Milkshake\]\]>>[^\n]*?<<set \$milkshake -= 1>>/, applyafter: '<<deadwood-reblooms-nutrition-meal-portion "milkshake">>', expected: 1 }
      ],
      'Canteen Lunch': [
        {
          // 只有原版叙事确认进餐的普通分支，才在离席链接里结算。
          srcmatch: /<<addinlineevent "(?:canteen_[156]|canteen_kylar_gaze)">>(?:(?!<<\/addinlineevent>>)[\s\S])*?(?=<<canteenlunchoptions>>)/g,
          applyafter: '<<set _deadwood_school_meal to true>>',
          expected: 4
        }
      ],
      'Canteen Lunch Sandwich': [{ srcmatch: /<<canteenlunchoptions>>/g, applybefore: '<<set _deadwood_school_meal to true>>', expected: 2 }],
      'Canteen Lunch Invite': [{ src: '<<canteenlunchoptions>>', applybefore: '<<set _deadwood_school_meal to ($phase isnot 0 or $rng lt 51)>>', expected: 1 }],
      'Canteen Lunch Unpopular Student': [{ src: '<<canteenlunchoptions>>', applybefore: '<<set _deadwood_school_meal to $phase isnot 1>>', expected: 1 }],
      Beach: [{ srcmatch: /\|Beach Milkshake\]\]>>[^\n]*?<<set \$milkshake -= 1>>/, applyafter: '<<deadwood-reblooms-nutrition-meal-portion "milkshake">>', expected: 1 }],
      Park: [{ srcmatch: /\|Beach Milkshake\]\]>>[^\n]*?<<set \$milkshake -= 1>>/, applyafter: '<<deadwood-reblooms-nutrition-meal-portion "milkshake">>', expected: 1 }],
      'Cafe Coffee Finish': [{ src: '<<link [[Next|Ocean Breeze]]>>', applyafter: '<<deadwood-reblooms-nutrition-cafe-meal "coffee">>', expected: 1 }],
      'Cafe Eat': [{ src: '<<link [[Next|Ocean Breeze]]>>', applyafter: '<<if ["fruit salad", "gingerbread"].includes($phase)>><<deadwood-reblooms-nutrition-cafe-meal $phase>><</if>>', expected: 1 }],
      'Cafe Pancakes': [
        {
          srcmatch: /<<link \[\[(?:Ignore the pervert and finish your food|Finish your food)\|Ocean Breeze\]\]>>/g,
          applyafter: '<<deadwood-reblooms-nutrition-cafe-meal $phase>>',
          expected: 4
        }
      ]
    }
  });
}
