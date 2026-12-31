import { contents } from '@/module/Equipment/Carry';
import Grip from './Grip';

/** 服装由框架统一注册，穿戴效果与商店是否营业无关。 */
export default function Clothes(core: typeof maplebirch): void {
  // 美化选择器按顺序取第一张图。兼容图先于两套底图，玩家保存的顺序仍由选择器读入。
  const packs = window.addonBeautySelectorAddon.getTypeOrder();
  const goose = packs.findIndex(pack => pack.type === 'Fem Goose ImagePack');
  const addon = packs.findIndex(pack => pack.type === 'Deadwood-Reblooms-Fem-Goose-Compilation');
  const base = Math.min(
    goose,
    packs.findIndex(pack => pack.type === 'Deadwood-Reblooms-Images')
  );
  if (base >= 0 && addon > base) packs.splice(base, 0, ...packs.splice(addon, 1));

  Grip(core);
  // 原版送修时按白名单重建物品。各模块停用期间也要保留原件的属性。
  core.tool.inject({
    locationPassage: {
      'Wardrobe Repair Crate Result': [
        {
          src: '...T.itemStatsIdentifierKeys,',
          applyafter: `\n\t"ivorySource", "${contents}", "deadwood_reblooms_blessed",`,
          expected: 1
        }
      ]
    }
  });
  // 原版详情先写连词，暴露度为零时 reveal 不会输出形容词。
  core.tool.macro.wrap(
    'reveal',
    function (next) {
      const join = this.output.lastChild?.textContent?.trim();
      if ((join !== '且' && join !== 'and') || !this.contextHas(ctx => ctx.name === 'wardrobeEquipped' || ctx.name === 'shopDetailsv2')) return next();
      if (join === '且') {
        this.output.normalize();
        const article = this.output.lastElementChild?.previousSibling;
        if (article?.nodeType === Node.TEXT_NODE) article.textContent = article.textContent!.replace(/(?:A|一件)\s*$/, '');
      }
      if (this.args[0]) return next();
      this.output.lastChild!.textContent = join === 'and' ? ' ' : '';
    },
    ':storyinit'
  );
  core.tool.onInit(() => {
    // 只细分原版未认出的戏装。
    const costume = window.getHalloweenCostume;
    window.getHalloweenCostume = () => {
      const result = costume();
      const { upper, lower, face } = V.worn;
      if (result === 'mixed' && upper.outfitPrimary?.lower === lower.name) {
        if (upper.name === "priest's robe") return 'monk';
        if (upper.name === "captain's jacket") return 'sailor';
      }
      if (result === 'none' && ['hound mask', 'demon mask'].includes(face.name)) return 'mixed';
      return result;
    };

    setup.shopDetails.weapon ??= {
      get name() {
        return lanSwitch('Weapon', '武器');
      },
      get desc() {
        return lanSwitch('Can be used in a fight while held.', '手持时可用于战斗。');
      },
      get details() {
        return lanSwitch('Police will ask you to put it away.', '警察会要求你收起武器。');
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

  const cape = 'deadwood-reblooms-winter-cape';
  core.char.use(
    'pre',
    ({ clothes: { head } }) => {
      if (head.name === 'hoodie' && head.item.variable === 'lolita winter cape') head.name = cape;
    },
    'combatMainPc'
  );
  core.char.use(
    {
      winterCape: {
        animationfn: options => options.animKey,
        showfn: ({ showClothing, clothes: { upper } }) => showClothing && upper.show && upper.item.variable === 'lolita winter cape' && upper.state === 'waist',
        srcfn: options => `${options.src}clothing/upper/${cape}/waist.png`,
        zfn: options => (options.armFrontPosition === 'default' ? 77.1 : 74),
        filters: ['worn_upper_acc']
      }
    },
    'combatMainPc'
  );
  core.char.use(
    'post',
    ({ clothes, src }, model) => {
      const layers = model!.layers;
      const hood = clothes.head.name === 'deadwood-reblooms-priest' || clothes.head.name === cape;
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
