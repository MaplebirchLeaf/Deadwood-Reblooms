import type { HandItem, HandSlot } from '../Equipment/Hands';

const slots: HandSlot[] = ['handheld', 'handheld_left'];
const name = 'spear of Virgo';

export default class Spear {
  public get hand(): 'left' | 'right' | undefined {
    for (const slot of slots) {
      const item = V.worn[slot];
      if (item?.name === name && item.integrity > 0) return slot === 'handheld' ? 'right' : 'left';
    }
  }

  // 归属由原版决定。只在交接时查两手、寄存处和各地衣柜，丢失后才允许从库房领回。
  private find(remove = false): boolean {
    const lockers = [V.store, V.wardrobe, ...Object.values(V.wardrobes)];
    for (const slot of slots) {
      for (const outfit of [V.worn, V.carried]) {
        if (outfit[slot]?.name !== name) continue;
        if (remove) outfit[slot] = clone(setup.clothes[slot][0]);
        return true;
      }
      for (const locker of lockers) {
        const i = locker[slot]?.findIndex((item: HandItem) => item.name === name);
        if (i >= 0) {
          if (remove) locker[slot].splice(i, 1);
          return true;
        }
      }
    }
    return false;
  }

  public get missing(): boolean {
    return (V.spear_vessel === 'held' || (V.spear_vessel === 'temple' && !!V.Temple.virgo)) && !this.find();
  }

  public take(): void {
    if (!this.missing) return;
    const slot = slots.find(s => V.worn[s] && !V.worn[s].index && (s === 'handheld' || setup.clothes.handheld[V.worn.handheld.index]?.holdPosition !== 'idle_both'));
    if (slot) maplebirch.SugarCube.Wikifier.wikifyEval(`<<generalWear "${slot}" "${name}">>`);
    else window.selectWardrobe('wardrobe', 'return').handheld.push(clone(setup.clothes.handheld.find((item: HandItem) => item.name === name)));
  }

  public return(): void {
    if (this.find(true)) maplebirch.get('Equipment')?.hands.refresh();
  }
}
