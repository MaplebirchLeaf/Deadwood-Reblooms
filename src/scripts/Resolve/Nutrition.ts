export default function Nutrition(maplebirch: typeof window.maplebirch): void {
  const meals = maplebirch.get('Resolve')!.nutrition;
  maplebirch.tool.onInit(() => meals.init());
  maplebirch.tool.addTo('StatusBar', 'deadwood-reblooms-nutrition-status');
  maplebirch.tool.addTo('MobileStats', 'deadwood-reblooms-nutrition-mobile');
  maplebirch.dynamic.regStateEvent('gate', 'deadwood-reblooms-companion-lunch', {
    extra: { passage: ['Canteen Lunch Robin', 'Canteen Lunch Robin CD 1', 'Canteen Robin Whitney', 'Canteen Lunch Robin Dolp', 'Canteen Lunch Kylar', 'Canteen Lunch Sydney'] },
    cond: () => maplebirch.SugarCube.State.passages.at(-2) === 'Canteen',
    action: () => meals.meal('school_lunch')
  });
  maplebirch.tool.wrap(
    'canteenlunchoptions',
    function (next) {
      if (T.deadwood_school_meal) meals.meal('school_lunch');
      return next();
    },
    'storyinit'
  );
  maplebirch.tool.wrap(
    'CafeExhibitionismLegsPartNormalTerminate',
    next => {
      if (V.phase === 'pancakes' || V.phase === 'crepes') meals.meal(V.phase);
      return next();
    },
    'storyinit'
  );

  const numberFormat = { roundingMode: 'trunc', notation: 'compact' } as const;
  const amount = new Intl.NumberFormat('en-gb', numberFormat);
  const doorstep = { src: '<<cleareventpool>>', applyafter: '\n<<deadwood-reblooms-doorstep-food-pool>>', expected: 1 };
  const farmBreakfast = {
    srcmatch: /\|Farm Breakfast\]\]>>/g,
    applyafter: '<<deadwood-reblooms-nutrition-meal-portion `["fruit_salad", "crepes", "tart", "full_english_breakfast", "omelette"][Math.clamp(Math.ceil($rng / 20) - 1, 0, 4)]`>>',
    expected: 3
  };
  const takeaway = [
    { srcmatch: /\|Beach Milkshake\]\]>>[^\n]*?<<set \$milkshake -= 1>>/, applyafter: '<<deadwood-reblooms-nutrition-meal-portion "milkshake">>', expected: 1 },
    { srcmatch: /\|Balloon Consume\]\]>>[^\n]*?<<set \$popcorn -= 1>>/, applyafter: '<<deadwood-reblooms-nutrition-meal-portion "balloon_popcorn">>', expected: 1 }
  ];
  // 原版日志会停止点击冒泡。捕获阶段仍能接到产品格的点击。
  document.addEventListener('click', selectProduct, true);

  function selectProduct(event: MouseEvent): void {
    if (!(event.target instanceof Element)) return;
    const tile = event.target.closest<HTMLButtonElement>('#journalInv button.deadwood-reblooms-nutrition-product');
    if (!tile) return;
    const key = tile.dataset.product;
    const grid = tile.parentElement;
    if (!key || !grid || !meals.active || !meals.portable(key)) return;

    const previous = grid.querySelector('button.deadwood-reblooms-nutrition-product.selected');
    previous?.classList.remove('selected');
    previous?.setAttribute('aria-expanded', 'false');
    grid.closest('details')?.querySelector('.deadwood-reblooms-nutrition-product-details')?.remove();
    if (previous === tile) return;

    // 找到同一行的最后一格再插入详情，保留原来的图标行。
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
          to: 'jQuery(document).off("change.deadwoodRebloomsProducts", "#listbox--invdisplay").on("change.deadwoodRebloomsProducts", "#listbox--invdisplay", function (e) {\n\t\t\t\tthis.closest("details")?.querySelector(".deadwood-reblooms-nutrition-product-details")?.remove();',
          expected: 1
        },
        {
          src: '<<set $_filter to _args[0] || "all">>',
          applyafter: '\n\t<<set _journal_meals to maplebirch.get("Resolve")?.nutrition>>',
          expected: 1
        },
        {
          srcmatch: /<div class="item" @tooltip="_tooltip">\s*<<foodstufficon _foodstuffKey>>\s*<hr>\s*<<= _amount>>\s*<\/div>/,
          to: '<<if _journal_meals?.active and _journal_meals.portable(_foodstuffKey)>><<deadwood-reblooms-nutrition-product _foodstuffKey _tooltip _amount>><<else>>$&<</if>>',
          expected: 1
        }
      ]
    },
    locationPassage: {
      'Domus House Knock': [doorstep],
      'Danube House Knock': [doorstep],
      Kitchen: [{ src: '<<ingredientsSupplied ', applybefore: '<<deadwood-reblooms-orphanage-meal>>\n', expected: 1 }],
      'Soup Kitchen': [{ src: '<<kitchenicon "pot-clean">>', applybefore: '<<deadwood-reblooms-soup-kitchen-meal>>\n', expected: 1 }],
      'Farm Breakfast Eat': [farmBreakfast],
      'Farm Breakfast Make': [farmBreakfast],
      'Farm Cottage': [{ src: '|Farm Breakfast Tea Receive]]>><<pass 5>>', applyafter: '<<if C.npc.Alex.lust lt 20>><<deadwood-reblooms-nutrition-meal-portion "tea">><</if>>', expected: 1 }],
      'Farm Breakfast Tea Receive': [{ src: '|Farm Breakfast Just]]>>', applyafter: '<<deadwood-reblooms-nutrition-meal-portion "tea">>', expected: 1 }],
      'Cliff Street': [{ src: '|Cliff Street Dish Handout Accept]]>>', applyafter: '<<deadwood-reblooms-nutrition-meal-portion $cliffDish>>', expected: 1 }],
      "Robin's Lemonade": [{ src: '<<wearProp "lemonade">>', applyafter: '<<deadwood-reblooms-nutrition-meal-portion "lemonade">>', expected: 1 }],
      Canteen: [{ srcmatch: /\|Canteen Milkshake\]\]>>[^\n]*?<<set \$milkshake -= 1>>/, applyafter: '<<deadwood-reblooms-nutrition-meal-portion "milkshake">>', expected: 1 }],
      'Canteen Lunch': [
        {
          // 只有确认进餐的分支才在显示离席选项时结算。
          srcmatch: /<<addinlineevent "(?:canteen_[156]|canteen_kylar_gaze)">>(?:(?!<<\/addinlineevent>>)[\s\S])*?(?=<<canteenlunchoptions>>)/g,
          applyafter: '<<set _deadwood_school_meal to true>>',
          expected: 4
        }
      ],
      'Canteen Lunch Sandwich': [{ srcmatch: /<<canteenlunchoptions>>/g, applybefore: '<<set _deadwood_school_meal to true>>', expected: 2 }],
      'Canteen Lunch Sandwich Finish': [{ src: '<<effects>>', applyafter: "<<run maplebirch.get('Resolve')?.nutrition.meal('school_lunch')>>", expected: 1 }],
      'Canteen Lunch Invite': [{ src: '<<canteenlunchoptions>>', applybefore: '<<set _deadwood_school_meal to ($phase isnot 0 or $rng lt 51)>>', expected: 1 }],
      'Canteen Lunch Unpopular Student': [{ src: '<<canteenlunchoptions>>', applybefore: '<<set _deadwood_school_meal to $phase isnot 1>>', expected: 1 }],
      Beach: [...takeaway],
      Park: [...takeaway],
      'Balloon Purchase': [
        { src: '<<trauma -3>><<pass 15>>', applyafter: '<<deadwood-reblooms-nutrition-meal-portion "balloon_popcorn">>', expected: 1 },
        {
          src: '<<stress -9>><<pass 15>>',
          applyafter: `<<deadwood-reblooms-nutrition-meal-portion \`$phase is 'hot cocoa' ? 'hot_cocoa' : $phase is 'hot cider' ? 'balloon_hot_cider' : 'lemonade'\`>>`,
          expected: 1
        }
      ],
      'Cafe Coffee Finish': [{ src: '<<wearProp "coffee">>', applyafter: "<<run maplebirch.get('Resolve')?.nutrition.meal('coffee')>>", expected: 1 }],
      'Cafe Eat': [{ src: '<<effects>>', applyafter: `<<if typeof $phase is 'string'>><<run maplebirch.get('Resolve')?.nutrition.meal($phase)>><</if>>`, expected: 1 }],
      'Gwylan Ocean Breeze Watch': [
        { src: '<<effects>>', applyafter: '<<deadwood-reblooms-nutrition-cafe-meal>>', expected: 1 },
        {
          // 格威岚和罗宾都在场时，奶昔与复习共用 phase2 的 2。
          srcmatch: /<<elseif \$phase2 is 2>>(?=\s*<<switch \$phase>>)/,
          applybefore: `<<elseif $phase is "milkshake" and [2, 3, 4].includes($phase2)>>
    <<wearProp "milkshake">>
    <<lanSwitch 'You take a few sips of the milkshake.' '你喝了几口奶昔。'>><br><br>
  `,
          expected: 1
        }
      ],
      'Cafe Cream Bun': [{ src: '<<wearProp "cream buns">>', applyafter: "<<run maplebirch.get('Resolve')?.nutrition.meal('deluxe_cream_bun')>>", expected: 1 }],
      'Cafe Pancakes': [
        {
          srcmatch: /\|Ocean Breeze\]\]>>/g,
          applyafter: "<<run maplebirch.get('Resolve')?.nutrition.meal($phase)>>",
          expected: 4
        }
      ]
    }
  });
}
