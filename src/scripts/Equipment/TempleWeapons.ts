export default function TempleWeapons(maplebirch: typeof window.maplebirch): void {
  const weapons = maplebirch.get('Equipment')!.templeWeapons;
  maplebirch.combat.CombatAction.reg({
    id: 'deadwood-reblooms-temple-weapon',
    actionType: ['leftaction', 'rightaction'],
    combatType: 'Tentacle',
    cond: ctx => !!maplebirch.get('Equipment') && weapons.can(ctx.actionType === 'leftaction' ? 'left' : 'right'),
    display: () => (weapons.weapon === 'whip' ? lanSwitch('Strike with whip', '挥鞭') : lanSwitch('Strike with baton', '挥棍')),
    value: () => 'deadwoodTempleWeapon',
    color: 'def',
    order: 1,
    effect: ctx => `<<deadwood-reblooms-weapon-hit '${ctx.actionType === 'leftaction' ? 'left' : 'right'}'>>`
  });
}
