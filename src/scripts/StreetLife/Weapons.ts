export default function Weapons(maplebirch: typeof window.maplebirch): void {
  for (const hand of ['left', 'right'] as const) {
    maplebirch.combat.CombatAction.reg({
      id: `street-weapon-${hand}`,
      actionType: hand === 'left' ? 'leftaction' : 'rightaction',
      combatType: 'Default',
      cond: () => maplebirch.get('StreetLife')?.weapons.canUse(hand) === true,
      display: () => {
        const data = maplebirch.get('StreetLife')?.weapons.held(hand);
        if (!data) return '';
        return data.streetWeapon ? lanSwitch(`Fire ${data.name}`, `使用${data.cn_name_cap}开火`) : lanSwitch(`Use ${data.name}`, `使用${data.cn_name_cap}`);
      },
      value: () => `streetWeapon${hand}`,
      color: 'def',
      difficulty: () => {
        const firearm = maplebirch.get('StreetLife')?.weapons.held(hand)?.streetWeapon;
        if (!firearm) return '';
        const rounds = V.StreetLife.ammo[firearm.ammo];
        const shots = Math.min(firearm.shots, rounds);
        return lanSwitch(`${rounds} ${rounds === 1 ? 'round' : 'rounds'} remaining · Fires ${shots} round${shots === 1 ? '' : 's'}`, `剩余 ${rounds} 发 · 本次耗弹 ${shots} 发`);
      },
      effect: `<<deadwood-reblooms-street-weapon '${hand}'>>`
    });
  }
}
