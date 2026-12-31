export default function Shop(core: typeof maplebirch): void {
  core.tool.onInit(() => {
    const stock = {
      handheld: ['backpack', 'gymbag', 'luggage'],
      face: ['gasmask', 'bandanna'],
      upper: ['hoodie', 'puffer'],
      lower: ['cargo'],
      head: ['cap', 'sou'],
      feet: ['work']
    };
    for (const [slot, styles] of Object.entries(stock)) {
      for (const piece of setup.clothes[slot]) if (styles.includes(piece.variable)) piece.shop.pushUnique('deadwood-reblooms-street');
    }
  });
  core.tool.macro.wrap(
    'shopCategoryTabs',
    function (next) {
      if (V.shopName !== 'deadwood-reblooms-street') return next();
      new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-street-tabs>>');
    },
    ':storyinit'
  );

  // 原版夜间默认商店打烊，只能偷窃。酒吧里的武器商人夜间照常收款。
  core.tool.inject({
    widgetPassage: {
      'Clothing Shop v2 Widgets': [{ src: '$shopName isnot "forest"', applyafter: ' and $shopName isnot "deadwood-reblooms-street"', expected: 1 }]
    }
  });
}
