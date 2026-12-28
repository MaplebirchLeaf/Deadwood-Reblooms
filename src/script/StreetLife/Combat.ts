export default function Combat(core: typeof maplebirch): void {
  const { weapons } = core.get('StreetLife')!;
  const hands = ['left', 'right'] as const;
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
        return weapon.streetWeapon ? lanSwitch(`Fire ${weapon.name}`, `用${weapon.cn_name_cap}开火`) : lanSwitch(`Use ${weapon.name}`, `使用${weapon.cn_name_cap}`);
      },
      value: () => `streetWeapon${hand}`,
      color: 'def',
      difficulty: () => {
        const attack = weapons.attack(hand);
        if (!attack?.shots) return '';
        const { rounds, shots, aim, crime } = attack;
        const shared = hand === 'right' && weapons.attack('left')?.weapon.streetWeapon?.ammo === attack.weapon.streetWeapon.ammo;
        let hint = lanSwitch(`${rounds} left · Fires ${shared ? 'up to ' : ''}${shots} round${shots === 1 ? '' : 's'}`, `剩余 ${rounds} 发 · ${shared ? '最多' : ''}消耗 ${shots} 发`);
        if (shared) hint += lanSwitch(' (left hand fires first)', '（左手优先）');
        if (!V.settings.blindStatsEnabled) hint += lanSwitch(' · Damage ', ' · 伤害 ') + Number((aim * 100).toFixed(2)) + '%';
        return crime ? hint + ' <<combatcrime "assault">>' : hint;
      },
      effect: `<<deadwood-reblooms-street-weapon '${hand}'>>`
    });
  }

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
