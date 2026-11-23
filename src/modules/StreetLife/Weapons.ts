import ammunition from '../../assets/street/ammunition.json';

export default class Weapons {
  public readonly ammunition = ammunition;

  public constructor(private readonly core: typeof maplebirch) {}

  public held(hand: 'left' | 'right') {
    if (hand !== 'right' && (hand !== 'left' || !this.core.get('LifeSimulation'))) return undefined;
    const item = V.worn?.[hand === 'right' ? 'handheld' : 'handheld_left'];
    return item?.index ? setup.clothes.handheld[item.index] : undefined;
  }

  public get firearmEquipped(): boolean {
    return !!(this.held('right')?.streetWeapon || this.held('left')?.streetWeapon);
  }

  public canUse(hand: 'left' | 'right'): boolean {
    const weapon = this.held(hand);
    if (!weapon) return false;
    const firearm = weapon.streetWeapon;
    const targetIndex = V[`${hand}target`];
    const target = V.NPCList?.[targetIndex];
    return (
      !!this.core.get('StreetLife') &&
      V.combat === 1 &&
      V.enemytype === 'man' &&
      V.enemyhealth > 0 &&
      V.consensual === 0 &&
      !V.possessed &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      V[`${hand}arm`] === 0 &&
      V.orgasmdown < 1 &&
      V.dissociation < 2 &&
      !(V.trance > 0 || V.panicparalysis > 0 || V.panicviolence > 0) &&
      !(V.pain >= 100 && V.willpowerpain === 0) &&
      V.position !== 'stalk' &&
      !V.gloryhole &&
      V.walltype !== 'front' &&
      Number.isInteger(targetIndex) &&
      targetIndex >= 0 &&
      (!V.fightTargets || V.fightTargets.includes(targetIndex)) &&
      target?.active === 'active' &&
      target.stance !== 'defeated' &&
      (V.enemyno < 2 || target.health > 0) &&
      (firearm ? V.StreetLife.ammo[firearm.ammo] > 0 : weapon.streetMelee > 0 || ['street_knife', 'street_stunner'].includes(weapon.variable))
    );
  }
}
