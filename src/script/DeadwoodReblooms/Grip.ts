export default function Grip(core: typeof maplebirch): void {
  const weapons = core.get('StreetLife')?.weapons;
  // 右手沿用原版握姿，受制时仅隐藏画面中的武器。
  core.tool.macro.after(
    'modelprepare-player-clothes',
    () => {
      const options = T.modeloptions;
      const right = options.worn.handheld;
      if (!right.index) return;
      if (right.setup.variable === 'virgo_spear') {
        // 借用原版分层道具，只占右手。剧情道具优先，副手仍可背包。
        right.index = 0;
        if (T.prop || options.arm_right === 'none' || V.worn.handheld.integrity <= 0 || (V.combat && V.rightarm !== 0)) return;
        const name = V.spear_vessel === 'held' ? 'tarnished' : 'restored';
        options.arm_right = 'hold';
        options.prop = {
          ...setup.propDefaults,
          ...setup.props[name + '_spear'],
          name: 'virgo-' + name,
          armPosition: 'handsfree',
          zIndex: 'handheld_over_sleeve',
          show: true
        };
      } else if (weapons && right.setup.variable.startsWith('street_') && (!weapons.held('right') || (V.combat && V.rightarm !== 0))) {
        right.index = 0;
        if (options.arm_right === 'hold') options.arm_right = 'idle';
      }
    },
    ':storyinit'
  );

  const layers: CanvasLayerMap = {};
  const animationfn = (options: CanvasModelOptionsData) => options.animKey;

  // 翻身后近侧换成左手。姿势取原版，武器取实物，没弹药时也还握在手里。
  core.char.use(
    'pre',
    options => {
      options.handGrip = {};
      if (!options.showPlayer || !options.showClothing || V.combat !== 1 || V.consensual !== 0) return;
      if (V.position === 'stalk' || V.gloryhole || V.walltype === 'front' || options.props.pillory.show) return;
      for (const hand of ['right', 'left'] as const) {
        const front = (options.position === 'missionary') === (hand === 'right');
        if (V[`${hand}arm`] !== 0 || (front ? options.armFrontPosition : options.armBackPosition) !== 'default') continue;
        const slot = hand === 'right' ? 'handheld' : 'handheld_left';
        const item = V.worn[slot];
        if (item?.name === 'spear of Virgo' && item.integrity > 0) {
          options.handGrip[front ? 'front' : 'back'] = V.spear_vessel === 'held' ? 'virgo_spear/tarnished' : 'virgo_spear';
        } else if (V.enemytype === 'man') {
          const weapon = weapons?.held(hand);
          if (weapon?.variable.startsWith('street_')) options.handGrip[front ? 'front' : 'back'] = weapon.variable;
        }
      }
    },
    'combatMainPc'
  );

  for (const side of ['front', 'back'] as const) {
    layers['hand_weapon_' + side] = {
      animationfn,
      z: (side === 'front' ? 75 : 30) - 0.1,
      showfn: options => !!options.handGrip[side],
      srcfn: options => `${options.src}clothing/handheld/${options.handGrip[side]}/${side}.png`
    };
  }
  // 仰卧时原版省略了远侧手臂。只补持物时从身后抬起的手腕和手指。
  layers.street_grip = {
    animationfn,
    z: 30,
    showfn: options => options.position === 'missionary' && !!options.handGrip.back,
    src: 'img/sex/missionary/clothing/handheld/street_grip.png',
    filtersfn: options => (options.clothes.hands.show && ['longleathergloves', 'mittens', 'fingerlessgloves'].includes(options.clothes.hands.name) ? ['worn_hands_main'] : ['body'])
  };
  core.char.use(layers, 'combatMainPc');
}
