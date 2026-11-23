export default function Hands(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets variablesStatic': [{ src: '<<set setup.wardrobeSkip to', applybefore: '<<run maplebirch.get("Equipment").hands.setup()>>\n', expected: 1 }],
      'Widgets Clothing': [
        // 损坏主手物品时，只检查该物品，副手鱼竿仍在，不应清除它的鱼饵。
        { src: '<<if $worn.handheld.type.includes("fishing_rod")>>', to: '<<if Array.prototype.includes.call($worn.handheld.type, "fishing_rod")>>', expected: 1 },
        {
          srcmatch: /<<widget "ruined">>(?:(?!<<\/widget>>)[\s\S])*?<<handheldruined>>/,
          applyafter: '\n\t<<generalRuined "handheld_left">>',
          expected: 1
        }
      ],
      'Widgets Wardrobe': [
        // 使用一个衣柜标签，两个内部槽仍交给原版存取，避免改写暂存记录。
        { src: '<<set _eIndextemNames to []>>', applybefore: '<<run _equip.push("handheld_left")>>\n', expected: 1 },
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
        { srcmatchgroup: /\$worn\.handheld\.(name|cn_name_cap)\b/g, to: '<<print maplebirch.get("Equipment").hands.item("bookbag").$1>>', expected: 1 },
        { src: '<<handheldruined>>', to: '<<generalRuined `maplebirch.get("Equipment").hands.item("bookbag").slot`>>', expected: 1 }
      ],
      'Ambient Weather And Seasonal Event Widgets': [{ srcmatchgroup: /\$worn\.handheld\.(name|cn_name_cap)\b/g, to: '<<print maplebirch.get("Equipment").hands.item("rainproof").$1>>', expected: 1 }]
    },
    locationPassage: {
      'Hospital Arrest Journey': [{ src: '<<handheldruined>>', applyafter: '<<generalRuined "handheld_left">>', expected: 1 }],
      // 中文原文一处分支遗漏了 $，修正标识符，英文继续使用原判断。
      'Gwylan Walk School Solo': [{ srcmatch: /\$?worn\.handheld\.type\.includes\("bookbag"\)/g, to: '$worn.handheld.type.includes("bookbag")', expected: 2 }],
      // 这里既有裸变量文本，也有 set/if。改物品引用，不接触原版的中英文句子。
      'Gwylan Ocean Breeze': [
        { srcmatch: /\$worn\.handheld/g, to: '_deadwood_bookbag', expected: 12 },
        { src: '<<unset $gwylan_cafe_walk_refused>>', applyafter: '\n<<set _deadwood_bookbag to maplebirch.get("Equipment").hands.item("bookbag") ?? $worn.handheld>>', expected: 1 }
      ],
      'School Passout Gang Rape': [
        { srcmatch: /\$worn\.handheld/g, to: '_deadwood_bookbag', expected: 5 },
        {
          src: '<<if _deadwood_bookbag.type.includes("bookbag")>>',
          applybefore: '<<set _deadwood_bookbag to maplebirch.get("Equipment").hands.item("bookbag") ?? $worn.handheld>>\n',
          expected: 1
        }
      ],
      // 雨伞在任一手都能遮雨，共同撑伞的原版人物对白和天气规则保持原样。
      'Mansion Talk Chat 2': [{ srcmatchgroup: /(<<print )\$worn\.handheld\.(name|cn_name_cap)(>>)/g, to: '$1maplebirch.get("Equipment").hands.item("rainproof").$2$3', expected: 1 }],
      'Robin Walk Home': [{ srcmatchgroup: /\$worn\.handheld\.(name|cn_name_cap)\b/g, to: '<<print maplebirch.get("Equipment").hands.item("rainproof").$1>>', expected: 2 }]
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

  // 保留原版宏的上下文，装备前检查，变更后才刷新功能标签。
  for (const name of ['generalWear', 'equipClothesItemFromDefault', 'generalWearFromWardrobe', 'generalOn', 'generalStoreon']) {
    maplebirch.tool.macro.wrap(name, function (next) {
      const hands = maplebirch.get('Equipment')?.hands;
      let slot = this.args[0];
      let item: Record<string, any> | undefined;
      if (name === 'generalWear' || name === 'equipClothesItemFromDefault') {
        item = typeof this.args[1] === 'string' ? setup.clothes[slot]?.find((held: any) => held.name === this.args[1]) : setup.clothes[slot]?.[this.args[1]];
      } else if (name === 'generalWearFromWardrobe') item = (window as typeof window & { selectWardrobe(): Record<string, any> }).selectWardrobe()[slot]?.[this.args[1]];
      else if (name === 'generalOn') item = V.carried[slot];
      else {
        slot = this.args[1];
        const option = this.args[2];
        if (!['wardrobe', 'delete', 'return', 'check'].includes(option) && !V.wardrobes[option] && T.equipSkip?.[slot] !== true) {
          item = V.store[slot]?.find((held: any) => held.location === this.args[0]);
        }
      }
      if (item && hands && !hands.prepare(item, slot)) {
        new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-hands-conflict>>');
        return;
      }
      const result = next();
      if (['handheld', 'handheld_left'].includes(slot)) hands?.refresh();
      return result;
    });
  }

  for (const [name, slotArg] of [
    ['generalStrip', 0],
    ['generalUndress', 1]
  ] as const) {
    maplebirch.tool.macro.wrap(name, function (next) {
      const result = next();
      if (['handheld', 'handheld_left'].includes(this.args[slotArg])) maplebirch.get('Equipment')?.hands.refresh();
      return result;
    });
  }

  maplebirch.tool.macro.wrap('generalRuined', function (next) {
    const slot = this.args[0];
    const rod = ['handheld', 'handheld_left'].includes(slot) && Array.prototype.includes.call(V.worn[slot]?.type ?? [], 'fishing_rod');
    const result = next();
    if (rod && V.worn[slot]?.name === 'naked') delete V.fishing.currentBait;
    return result;
  });

  // 快捷宏扩展两个槽，刷新由它们调用的通用宏负责，storeon 无需再次包装。
  for (const name of ['handheldstrip', 'handheldundress', 'handheldon', 'storeonhandheld']) {
    maplebirch.tool.macro.wrap(name, function (next) {
      const result = next();
      if (!maplebirch.get('Equipment')) return result;
      const args = this.args.map((value: unknown) => JSON.stringify(value) ?? 'undefined');
      let code: string;
      switch (name) {
        case 'handheldstrip':
          code = '<<generalStrip "handheld_left">>';
          break;
        case 'handheldon':
          code = '<<generalOn "handheld_left">>';
          break;
        case 'handheldundress':
          code = `<<generalUndress ${args[0]} "handheld_left">>`;
          break;
        default:
          code = `<<generalStoreon ${args[0]} "handheld_left" ${args[1] ?? 'undefined'}>>`;
      }
      new maplebirch.SugarCube.Wikifier(this.output, code);
      return result;
    });
  }

  for (const name of ['wardrobeList', 'oldWardrobeList']) {
    maplebirch.tool.macro.wrap(name, function (next) {
      const result = next();
      if (this.args[0] === 'handheld' && maplebirch.get('Equipment')) new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-hands-stock>>');
      return result;
    });
  }
  maplebirch.tool.macro.wrap('wardrobewear', function (next) {
    const result = next();
    V.wear_handheld_left = 'none';
    maplebirch.get('Equipment')?.hands.refresh();
    return result;
  });

  maplebirch.tool.macro.wrap('tryOnReset', function (next) {
    const result = next();
    maplebirch.get('Equipment')?.hands.snapshot();
    return result;
  });
  maplebirch.tool.macro.wrap('buyTryOnClothes', function (next) {
    maplebirch.get('Equipment')?.hands.snapshot();
    return next();
  });
}
