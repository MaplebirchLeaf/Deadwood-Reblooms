declare global {
  interface MaplebirchStory {
    setClothingFilter(options: CanvasModelOptionsData, slot: string, item: object, setup: object, suffix: string, channel: string, colour: string): void;
  }

  interface Window {
    getClothingOptionsItem(slot: string, item: object): Record<string, any>;
    getCustomClothesColourCanvasFilter(colour: string): object;
  }
}

export default function Model(core: typeof maplebirch): void {
  const { hands } = core.get('Equipment')!;
  const views = new WeakMap<CanvasModelOptionsData, CanvasModelOptionsData>();
  core.services.addonPlugin.constants.push('setClothingFilter');

  // 原版只为固定部位取装。副手只跟随玩家，不带进同用 main 的 NPC。
  core.tool.macro.after(
    'modelprepare-player-clothes',
    () => {
      const options = T.modeloptions;
      const item = V.worn.handheld_left;
      if (!item?.index || (options.prop && options.prop.armPosition !== 'handsfree')) return;
      const original = setup.clothes.handheld[item.index];
      if (original?.name !== item.name) return;
      // 专用左手图随实物显示，关闭街头玩法也保留副手外观。
      if (original.variable.startsWith('street_') || original.variable === 'virgo_spear') {
        if (item.integrity > 0 && (!V.combat || V.leftarm === 0)) options.handLeft = original.variable === 'virgo_spear' && V.spear_vessel === 'held' ? 'virgo_spear/tarnished' : original.variable;
        return;
      }
      if (options.arm_right === 'none') return;
      options.handheld_left = window.getClothingOptionsItem('handheld_left', item).handheld_left;
      if (item.colour === 'custom') options.filters.worn_handheld_left_custom = item.colourCanvasFilter || window.getCustomClothesColourCanvasFilter(item.colourCustom);
      if (item.accessory_colour === 'custom')
        options.filters.worn_handheld_left_acc_custom = item.accessory_colourCanvasFilter || window.getCustomClothesColourCanvasFilter(item.accessory_colourCustom);
      // 鱼竿阻止自动遮挡，衣物指定的手势仍优先。
      if (options.arm_right === 'cover' && original.holdingPreventsRightCover && !setup.clothes_all_slots.some((slot: string) => ['right_cover', 'cover_both'].includes(V.worn[slot]?.holdPosition))) {
        options.arm_right = 'hold';
      } else if (!options.worn.handheld.index && options.arm_right === 'idle') {
        options.arm_right = original.holdPosition === 'right_cover' ? 'cover' : 'hold';
      }
    },
    ':storyinit'
  );

  core.char.use(
    'pre',
    options => {
      views.delete(options);
      const item = options.handheld_left;
      if (!item) return;
      const { setClothingFilter } = core.host.sugarcube.scope;
      setClothingFilter(options, 'handheld_left', item, item.setup, '', 'colour_sidebar', 'colour');
      setClothingFilter(options, 'handheld_left', item, item.setup, '_acc', 'accessory_colour_sidebar', 'accColour');
      if (item.setup.mask_img === 1 && !options.headMask.length) options.headMask.push(`img/clothes/handheld/${item.setup.variable}/mask.png`);
      if (item.setup.zIndex === 'over_head') {
        options.handheld_overhead = true;
        options.angel_halo_lower = options.arm_right !== 'cover';
      }
      views.set(options, {
        ...options,
        worn: { ...options.worn, handheld: item },
        handheld_animation: item.setup.name === 'heart hand warmer' ? 'handWarmer' : 'idle'
      });
    },
    ['main', core.char.pet.modelName]
  );

  core.char.use(
    'pre',
    options => {
      options.streetBag = '';
      if (!options.showPlayer || !options.showClothing) return;
      const bag = hands.item('bookbag');
      if (!bag || bag.integrity <= 0 || !['backpack', 'hiking_backpack', 'tactical_backpack'].includes(bag.variable)) return;
      options.streetBag = bag.variable;
      if (bag.colour === 'custom') options.filters.worn_pack_custom = bag.colourCanvasFilter || window.getCustomClothesColourCanvasFilter(bag.colourCustom);
      core.host.sugarcube.scope.setClothingFilter(options, 'pack', bag, setup.clothes.handheld[bag.index], '', 'colour_sidebar', 'colour');
    },
    'combatMainPc'
  );
  core.char.use(
    {
      street_pack: {
        animationfn: options => options.animKey,
        z: 25,
        showfn: options => !!options.streetBag,
        srcfn: options => `${options.src}clothing/handheld/${options.streetBag}/back.png`,
        filters: ['worn_pack']
      }
    },
    'combatMainPc'
  );

  // 原版 handheld_left 是同件物品的左侧贴图。整组图层共享一次副手视图，保留原版姿势、配件和图案。
  core.tool.onInit(() => {
    const layers: CanvasLayerMap = {
      street_left: {
        animation: 'idle',
        showfn: options => !!options.handLeft && options.show_clothes && !options.hide_all && options.arm_left !== 'none',
        srcfn: options => `img/clothes/handheld/${options.handLeft}/left-${options.arm_left}.png`,
        zfn: options => (options.arm_left === 'cover' ? core.char.ZIndices.left_cover_arm : core.char.ZIndices.armsidle) - 0.1
      }
    };
    for (const [name, native] of Object.entries<LayerConfig>(Renderer.CanvasModels.main.layers)) {
      if (!name.startsWith('handheld_')) continue;
      const layer: LayerConfig = { ...native };
      // 遮挡姿势只换肩带，包身仍在翅膀与长发后面。
      if (name === 'handheld_back' || name === 'handheld_back_acc') {
        const show = native.showfn!;
        layer.showfn = function (options: CanvasModelOptionsData) {
          const cover = options.arm_right === 'cover' && ['hiking_backpack', 'tactical_backpack'].includes(options.worn.handheld.setup.variable);
          return show.call(this, cover ? { ...options, arm_right: 'hold' } : options);
        };
        layers[name] = { showfn: layer.showfn };
      }
      for (const [key, read] of Object.entries(layer)) {
        if (!key.endsWith('fn') || typeof read !== 'function') continue;
        layer[key] = function (this: LayerConfig, options: CanvasModelOptionsData) {
          const view = views.get(options);
          if (!view) return key === 'showfn' ? false : undefined;
          const value = read.call(this, view);
          if (key === 'filtersfn') return value?.map((filter: string) => filter.replace('worn_handheld', 'worn_handheld_left'));
          if (key === 'wornfn' && value) value.slot = 'handheld_left';
          return value;
        };
      }
      layers[name.replace('handheld_', 'handheld_secondary_')] = layer;
    }
    core.char.use(layers, 'main', { pet: true });
  });
}
