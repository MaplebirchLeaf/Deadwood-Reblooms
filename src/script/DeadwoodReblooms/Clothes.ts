/** 服装由框架统一注册，穿戴效果与商店是否营业无关。 */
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
    return options.show_clothes && face?.alpha > 0 && ['street_balaclava', 'street_three_hole_mask'].includes(face.setup?.variable);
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

  const wear = {
    head: ['headwear'],
    upper: ['upper', 'upperFrontSleeves'],
    lower: ['frontLower'],
    feet: ['footwearFront']
  } as const;
  const outfits = new Set(['pirate-tricorn', 'pirate-boots', 'captain', 'priest', 'ritual-coat', 'ritual-gown'].map(id => 'deadwood-reblooms-' + id));
  const ears = ['horseEars', 'foxEars', 'wolfEars', 'catEars', 'cowEars', 'whaleFins'];

  core.char.use(
    'post',
    ({ clothes, src }, model) => {
      const layers = model!.layers;
      const hood = clothes.head.name === 'deadwood-reblooms-priest';
      for (const [slot, names] of Object.entries(wear)) {
        const source = hood && slot === 'head' && clothes.upper.name === clothes.head.name ? 'upper' : slot;
        const grade = outfits.has(clothes[slot].name) && integrityKeyword(V.worn[source], source);
        for (const name of names) {
          const layer = layers[name];
          const mask = Array.isArray(layer.masksrc) && layer.masksrc.length === 1 ? layer.masksrc[0] : layer.masksrc;
          if (mask && !(typeof mask === 'string' && mask.includes('/deadwood-reblooms-wear/'))) continue;
          layer.masksrc = layer.show && grade && grade !== 'full' ? `${src}clothing/deadwood-reblooms-wear/${grade}.png` : undefined;
        }
      }

      const custom = hood || clothes.head.name === 'deadwood-reblooms-pirate-tricorn';
      for (const part of ears) {
        const own = part === 'horseEars' || part === 'whaleFins';
        if (!custom && !own) continue;
        for (const side of ['Back', 'Front']) {
          const layer = layers[part + side];
          if (!layer?.show) continue;
          const exposed = part === 'horseEars' && clothes.head.name === 'witchsage';
          if (own) layer.masksrc = !custom && !exposed ? layers.hair.masksrc : undefined;
          if (!layers.headwear.show || exposed) continue;
          if (hood || (custom && part !== 'cowEars' && part !== 'whaleFins')) layer.show = false;
          else if (side === 'Front' && (custom || layer.masksrc)) layer.z = layers.headwear.z! - 0.1;
        }
      }
    },
    'combatMainPc'
  );
}
