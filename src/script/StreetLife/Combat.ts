export default function Combat(core: typeof maplebirch): void {
  const { weapons } = core.get('StreetLife')!;
  const hands = ['left', 'right'] as const;
  core.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-street-weapon-warning', passage: ['School Front Courtyard', 'School Rear Courtyard', 'Hospital Foyer'] });
  core.tool.macro.before(
    'asylumBind',
    function () {
      if (V.passage === 'Asylum Intro' && weapons.armed) new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-street-weapon-warning>>');
    },
    ':storyinit'
  );

  for (const hand of hands) {
    if (core.get('Equipment'))
      core.combat.actions.reg({
        id: `street-draw-${hand}`,
        actionType: `${hand}action`,
        cond: () => !!weapons.quick(hand),
        display: () => {
          const item = weapons.quick(hand)!;
          return lanSwitch(`Draw ${item.name}`, `取出${setup.clothes.handheld[item.index].cn_name_cap}`);
        },
        value: () => `streetDraw${hand}`,
        color: 'def',
        effect: `<<deadwood-reblooms-street-draw '${hand}'>>`
      });
    core.combat.actions.reg({
      id: `street-weapon-${hand}`,
      actionType: `${hand}action`,
      cond: () => !!weapons.attack(hand),
      display: () => {
        const weapon = weapons.held(hand)!;
        return weapons.guns[weapon.variable] ? lanSwitch(`Fire ${weapon.name}`, `用${weapon.cn_name_cap}开火`) : lanSwitch(`Use ${weapon.name}`, `使用${weapon.cn_name_cap}`);
      },
      value: () => `streetWeapon${hand}`,
      color: 'def',
      difficulty: () => {
        const attack = weapons.attack(hand);
        if (!attack) return '';
        const { rounds, shots, aim, crime } = attack;
        const warning = crime ? ' <<combatcrime "assault">>' : '';
        if (attack.blessed) return lanSwitch('Blessed', '已洗礼');
        if (!shots) return (attack.weapon.variable === 'street_stunner' ? lanSwitch('Can free your other arm', '另一条手臂被抓时可用来挣脱') : lanSwitch('Melee attack', '近身攻击')) + warning;
        const shared = hand === 'right' && V.leftaction === 'streetWeaponleft' && weapons.attack('left')?.gun?.ammo === attack.gun.ammo;
        let hint = lanSwitch(`${rounds} left · Fires ${shared ? 'up to ' : ''}${shots} round${shots === 1 ? '' : 's'}`, `剩余 ${rounds} 发 · ${shared ? '最多' : ''}消耗 ${shots} 发`);
        if (shared) hint += lanSwitch(' (left hand fires first)', '（左手优先）');
        if (!V.settings.blindStatsEnabled) hint += lanSwitch(' · Damage ', ' · 伤害 ') + Number((aim * 100).toFixed(2)) + '%';
        return hint + warning;
      },
      effect: `<<deadwood-reblooms-street-weapon '${hand}'>>`
    });
  }

  core.tool.macro.before(
    'actionsman',
    function () {
      if (V.combat !== 1 || V.consensual !== 0 || V.position === 'stalk' || V.finish || T.combatend) return;
      for (const hand of hands) {
        const weapon = weapons.held(hand);
        const gun = weapon && weapons.guns[weapon.variable];
        if (!gun || V.StreetLife.ammo[gun.ammo] > 0) continue;
        const line = document.createElement('div');
        line.className = 'grey';
        line.textContent = lanSwitch(`${weapon.name_cap}: out of ammunition.`, `${weapon.cn_name_cap}没有子弹了。`);
        this.output.append(line);
      }
    },
    ':storyinit'
  );

  // 原版会在两次攻击之间切换目标，不能把已选的攻击转给旁人。
  core.tool.macro.before(
    'setnewtarget',
    () => {
      for (const hand of hands) {
        const action = `${hand}action` as const;
        if (V[action] === `streetWeapon${hand}` && V[`${hand}target`] === V.oldtarget) V[action] = 'rest';
      }
    },
    ':storyinit'
  );
}
