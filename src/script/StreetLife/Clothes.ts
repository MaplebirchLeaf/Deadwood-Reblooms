export default function Clothes(core: typeof maplebirch): void {
  core.tool.onInit(() => {
    setup.shopDetails.weapon ??= {
      get name() {
        return lanSwitch('Weapon', '武器');
      },
      get desc() {
        return lanSwitch('Can be used in a fight while held.', '手持时可用于战斗。');
      },
      get details() {
        return lanSwitch('Handguns and submachine guns share ammunition.', '手枪和冲锋枪共用手枪弹。');
      }
    };
  });

  const covered = (options: CanvasModelOptionsData) => {
    const face = options.worn.face;
    return options.show_clothes && face.alpha > 0 && ['street_balaclava', 'street_three_hole_mask'].includes(face.setup.variable);
  };
  core.char.use('pre', options => {
    if (covered(options)) options.show_hair = false;
  });
  core.char.use({
    'deadwood-reblooms-mask-neck': {
      animation: 'idle',
      showfn: covered,
      srcfn: options => `img/clothes/face/${options.worn.face.setup.variable}/neck.png`,
      zfn: () => core.char.ZIndices.under_upper - 1,
      alphafn: options => options.worn.face.alpha,
      filters: ['worn_face']
    }
  });

  if (!core.get('StreetLife')) return;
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
      for (const piece of setup.clothes[slot]) if (styles.includes(piece.variable)) piece.shop.pushUnique('deadwoodStreet');
    }
  });
  core.tool.macro.wrap(
    'shopCategoryTabs',
    function (next) {
      if (V.shopName !== 'deadwoodStreet') return next();
      new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-street-tabs>>');
    },
    ':storyinit'
  );

  // 原版夜间默认商店打烊，只能偷窃。酒吧里的武器商人夜间照常收款。
  core.tool.inject({
    widgetPassage: {
      'Clothing Shop v2 Widgets': [{ src: '$shopName isnot "forest"', applyafter: ' and $shopName isnot "deadwoodStreet"', expected: 1 }]
    }
  });
}
