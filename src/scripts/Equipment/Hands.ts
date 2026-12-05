export default function Hands(maplebirch: typeof window.maplebirch): void {
  const schoolBag = {
    srcmatchgroup: /\$worn\.handheld\.name isnot "naked"(?= and !\$worn\.handheld\.type\.includes\("bookbag"\))/g,
    to: '($worn.handheld.name isnot "naked" or $worn.handheld_left.name isnot "naked")'
  };
  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Clothing': [
        // 鱼饵在 generalRuined 实际毁掉鱼竿后清除。
        { srcmatch: /<<if \$worn\.handheld\.type\.includes\("fishing_rod"\)>>\s*<<unset \$fishing\.currentBait>>\s*<<\/if>>/, to: '', expected: 1 }
      ],
      'Widgets Events Science': [{ ...schoolBag, expected: 1 }],
      'Widgets Events English': [{ ...schoolBag, expected: 2 }],
      'Widgets Wardrobe': [
        {
          src: '<<elseif $wardrobeOption is "wear">>',
          applyafter: '\n\t\t\t<<if !maplebirch.get("Equipment").hands.prepare(_item, _slot, true)>><<deadwood-reblooms-hands-conflict>><<continue>><</if>>',
          expected: 1
        },
        {
          srcmatchgroup: /<<set _wardrobe_list to _args\[0\]>>/g,
          applyafter: '\n\t<<if _wardrobe_list is "handheld">><<deadwood-reblooms-hands-wardrobe>><</if>>',
          expected: 2
        }
      ],
      // 书包仍遵守原版课堂事件：左手携带不会被误判为忘带，也不会免于损坏。
      'Widgets School Events': [
        { srcmatchgroup: /\$worn\.handheld\.(name|cn_name_cap)\b/g, to: '<<print maplebirch.get("Equipment").hands.describe("bookbag").$1>>', expected: 1 },
        { src: '<<handheldruined>>', to: '<<generalRuined `maplebirch.get("Equipment").hands.item("bookbag").slot` false "worn">>', expected: 1 }
      ],
      'Ambient Weather And Seasonal Event Widgets': [
        { srcmatchgroup: /\$worn\.handheld\.(name|cn_name_cap)\b/g, to: '<<print maplebirch.get("Equipment").hands.describe("rainproof").$1>>', expected: 1 }
      ]
    },
    locationPassage: {
      'Hospital Arrest Journey': [{ src: '<<handheldruined>>', applyafter: '<<generalRuined "handheld_left">>', expected: 1 }],
      // 中文原文一处分支遗漏了 $，修正标识符，英文继续使用原判断。
      'Gwylan Walk School Solo': [{ srcmatch: /\$?worn\.handheld\.type\.includes\("bookbag"\)/g, to: '$worn.handheld.type.includes("bookbag")', expected: 2 }],
      // 这里既有裸变量文本，也有 set/if。改物品引用，不接触原版的中英文句子。
      'Gwylan Ocean Breeze': [
        { srcmatch: /\$worn\.handheld/g, to: '_deadwood_bookbag', expected: 12 },
        { src: '<<unset $gwylan_cafe_walk_refused>>', applyafter: '\n<<set _deadwood_bookbag to maplebirch.get("Equipment").hands.describe("bookbag")>>', expected: 1 }
      ],
      'School Passout Gang Rape': [
        { srcmatch: /\$worn\.handheld/g, to: '_deadwood_bookbag', expected: 5 },
        {
          src: '<<if _deadwood_bookbag.type.includes("bookbag")>>',
          applybefore: '<<set _deadwood_bookbag to maplebirch.get("Equipment").hands.describe("bookbag")>>\n',
          expected: 1
        }
      ],
      // 雨伞在任一手都能遮雨，共同撑伞的原版人物对白和天气规则保持原样。
      'Mansion Talk Chat 2': [{ srcmatchgroup: /(<<print )\$worn\.handheld\.(name|cn_name_cap)(>>)/g, to: '$1maplebirch.get("Equipment").hands.describe("rainproof").$2$3', expected: 1 }],
      'Robin Walk Home': [{ srcmatchgroup: /\$worn\.handheld\.(name|cn_name_cap)\b/g, to: '<<print maplebirch.get("Equipment").hands.describe("rainproof").$1>>', expected: 2 }]
    }
  });

  const overHead = (item: { setup: { zIndex?: string; mask_img?: number } }) => item.setup.zIndex === 'over_head' || item.setup.mask_img === 1;
  maplebirch.char.use(
    'before',
    options => {
      const primary = options.worn?.handheld;
      const secondary = options.worn?.handheld_left;
      if (!secondary?.index || !primary || options.arm_right === 'none' || (options.prop && options.prop.armPosition !== 'handsfree')) return;
      if (primary.index && (options.arm_right !== 'hold' || !overHead(secondary) || overHead(primary))) return;

      // 单独装备副手物品时，沿用它原本的持物图。已有手臂姿势时继续沿用原版判断。
      if (!primary.index && options.arm_right === 'idle') {
        const hold = setup.clothes.handheld[secondary.index]?.holdPosition;
        if (hold === 'right_cover') options.arm_right = 'cover';
        else if (!['idle_both', 'left_idle', 'left_cover'].includes(hold)) options.arm_right = 'hold';
      }

      // 原版从模型的主手层读取伞的遮罩。这里调整的是绘制槽，装备和颜色仍各自保留。
      options.worn.handheld = secondary;
      options.worn.handheld_left = primary;
      if (!options.filters) return;
      for (const suffix of ['_custom', '_acc_custom']) {
        const right = `worn_handheld${suffix}`;
        const left = `worn_handheld_left${suffix}`;
        [options.filters[right], options.filters[left]] = [options.filters[left], options.filters[right]];
      }
    },
    ['main', maplebirch.char.pet.modelName]
  );

  maplebirch.tool.onInit(() => {
    const nativeLayers = window.Renderer.CanvasModels.main.layers;
    const animationfn = (options: CanvasModelOptionsData) => (options.worn.handheld.setup.name === 'heart hand warmer' ? 'handWarmer' : 'idle');
    const layers = Object.entries({ ...nativeLayers, handheld_right: { ...nativeLayers.handheld_right, animationfn } }).filter(([name]) => name.startsWith('handheld_'));
    // 两件物品共用原版姿势和手持图层，颜色按各自的模型槽读取。
    const views = Object.fromEntries(
      layers.map(([name, native]) => {
        const layer: LayerConfig = { ...native };
        for (const [key, read] of Object.entries(native)) {
          if (!key.endsWith('fn') || typeof read !== 'function') continue;
          layer[key] = function (this: LayerConfig, options: CanvasModelOptionsData) {
            const item = options.worn?.handheld_left;
            if (!item?.index) return key === 'showfn' ? false : undefined;
            const view: CanvasModelOptionsData = { ...options, worn: { ...options.worn, handheld: item } };
            const value = read.call(this, view);
            return key === 'filtersfn' ? value?.map((filter: string) => filter.replace('worn_handheld', 'worn_handheld_left')) : value;
          };
        }
        return [name.replace('handheld_', 'handheld_secondary_'), layer];
      })
    );
    maplebirch.char.use({ ...views, handheld_right: { animationfn } }, 'main', { pet: true });
  });

  maplebirch.dynamic.regStateEvent('gate', 'deadwood-reblooms-hand-capabilities', {
    cond: () => !!V.worn?.handheld && !!V.worn.handheld_left,
    action: () => maplebirch.get('Equipment')?.hands.refresh()
  });
  maplebirch.dynamic.regTimeEvent('onBefore', ':deadwood-reblooms-hand-capabilities', {
    action: () => maplebirch.get('Equipment')?.hands.refresh()
  });

  maplebirch.tool.wrap('shopBuyItemStatus', next => {
    const result = next();
    const hands = maplebirch.get('Equipment')?.hands;
    if (hands && T.realSlot === 'handheld' && !hands.prepare(T.temp_choice, 'handheld')) T.wearingBlocked = true;
    return result;
  });

  const isHand = (slot: unknown) => slot === 'handheld' || slot === 'handheld_left';
  // 装备前检查另一只手，变更后刷新原版判断所需的功能标签。
  for (const name of ['generalWear', 'equipClothesItemFromDefault', 'generalWearFromWardrobe', 'generalOn', 'generalStoreon']) {
    maplebirch.tool.wrap(name, function (next) {
      const hands = maplebirch.get('Equipment')?.hands;
      const slot = this.args[name === 'generalStoreon' ? 1 : 0];
      if (!hands || !isHand(slot)) return next();
      let item: Record<string, any> | undefined;
      if (name === 'generalWear' || name === 'equipClothesItemFromDefault') {
        item = typeof this.args[1] === 'string' ? setup.clothes[slot]?.find((held: any) => held.name === this.args[1]) : setup.clothes[slot]?.[this.args[1]];
      } else if (name === 'generalWearFromWardrobe') item = (window as typeof window & { selectWardrobe(): Record<string, any> }).selectWardrobe()[slot]?.[this.args[1]];
      else if (name === 'generalOn') item = V.carried[slot];
      else {
        const option = this.args[2];
        if (!['wardrobe', 'delete', 'return', 'check'].includes(option) && !V.wardrobes[option] && T.equipSkip?.[slot] !== true) {
          item = V.store[slot]?.find((held: any) => held.location === this.args[0]);
        }
      }
      if (item && !hands.prepare(item, slot)) {
        new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-hands-conflict>>');
        return;
      }
      const result = next();
      hands.refresh();
      return result;
    });
  }

  for (const [name, slotArg] of [
    ['generalStrip', 0],
    ['generalUndress', 1]
  ] as const) {
    maplebirch.tool.wrap(name, function (next) {
      const result = next();
      if (isHand(this.args[slotArg])) maplebirch.get('Equipment')?.hands.refresh();
      return result;
    });
  }

  // 这几处原版剧情明确丢的是鱼竿。荒原事件中它可能已被临时卸到 carried。
  const lostRod = new Set([
    'Fishing Forest Lake Swarm Let Go',
    'Fishing Pier Swarm Let Go',
    'Fishing Pier Tentacles Let Go',
    'Fishing Moor Hiker Molestation Finish',
    'Fishing Moor Spiked Drink Molestation Finish'
  ]);
  maplebirch.tool.wrap(
    'handheldruined',
    function (next) {
      if (!lostRod.has(V.passage)) return next();
      const hands = maplebirch.get('Equipment')!.hands;
      for (const where of ['worn', 'carried'] as const) {
        const rod = hands.item('fishing_rod', where);
        if (rod) {
          new maplebirch.SugarCube.Wikifier(this.output, `<<generalRuined "${rod.slot}" false "${where}">>`);
          break;
        }
      }
    },
    'storyinit'
  );
  maplebirch.tool.wrap(
    'generalRuined',
    function (next) {
      const slot = this.args[0];
      if (!isHand(slot)) return next();
      const hands = maplebirch.get('Equipment')!.hands;
      const rod = hands.item('fishing_rod') ?? hands.item('fishing_rod', 'carried');
      const result = next();
      hands.refresh();
      if (rod && rod.slot === slot && rod !== V.worn[slot] && rod !== V.carried[slot]) delete V.fishing.currentBait;
      return result;
    },
    'storyinit'
  );

  // 原版的局部刷新只重画立绘。鱼竿出入手时，让侧栏重建自己的两个布局。
  maplebirch.tool.wrap('updatesidebarimg', next => {
    const mobile = document.getElementById('mobileStats');
    if (mobile) {
      const bait = V.options.fishingBaitSelection !== 'dropdown' && V.worn.handheld.type.includes('fishing_rod');
      if (bait !== !!mobile.querySelector('#bait-mobile-sidebar')) return maplebirch.SugarCube.UIBar.update();
    }
    return next();
  });

  // 只有全身衣物损坏才顺带销毁副手，单独销毁主手的原版入口仍处理主手。
  maplebirch.tool.wrap(
    'ruined',
    function (next) {
      const result = next();
      if (maplebirch.get('Equipment')) new maplebirch.SugarCube.Wikifier(this.output, '<<generalRuined "handheld_left">>');
      return result;
    },
    'storyinit'
  );

  // SugarCube 的 JSON.stringify 会把 undefined 编成存档数组，不能直接用作宏参数。
  const argument = (value: unknown) => (value === undefined ? 'undefined' : JSON.stringify(value));
  // 快捷宏负责两只手，通用宏负责实际存取和刷新。
  for (const [name, widget] of [
    ['handheldstrip', () => '<<generalStrip "handheld_left">>'],
    ['handheldon', () => '<<generalOn "handheld_left">>'],
    ['handheldundress', ([place]: unknown[]) => `<<generalUndress ${argument(place)} "handheld_left">>`],
    ['storeonhandheld', ([place, option]: unknown[]) => `<<generalStoreon ${argument(place)} "handheld_left" ${argument(option)}>>`]
  ] as const) {
    maplebirch.tool.wrap(name, function (next) {
      const result = next();
      if (maplebirch.get('Equipment')) new maplebirch.SugarCube.Wikifier(this.output, widget(this.args));
      return result;
    });
  }

  for (const name of ['wardrobeList', 'oldWardrobeList']) {
    maplebirch.tool.wrap(name, function (next) {
      const result = next();
      if (this.args[0] === 'handheld' && maplebirch.get('Equipment')) new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-hands-stock>>');
      return result;
    });
  }
  maplebirch.tool.wrap('wardrobewear', function (next) {
    const result = next();
    maplebirch.get('Equipment')?.hands.refresh();
    return result;
  });
}
