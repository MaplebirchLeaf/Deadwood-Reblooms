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

  // 查重只认还能用的矛。交还时连损毁的原件也一并收回。
  private find(remove = false): boolean {
    const matches = (item?: { name: string; integrity: number }) => item?.name === name && (remove || item.integrity > 0);
    let removed = false;
    const lockers = [V.store, V.wardrobe, ...Object.values(V.wardrobes)];
    for (const slot of slots) {
      for (const outfit of [V.worn, V.carried]) {
        if (!matches(outfit[slot])) continue;
        if (!remove) return true;
        outfit[slot] = clone(setup.clothes[slot][0]);
        removed = true;
      }
      for (const locker of lockers) {
        const items = locker[slot];
        if (!items) continue;
        for (let i = items.length - 1; i >= 0; i--) {
          if (!matches(items[i])) continue;
          if (!remove) return true;
          items.splice(i, 1);
          removed = true;
        }
      }
    }
    return removed;
  }

  public get missing(): boolean {
    return (V.spear_vessel === 'held' || (V.spear_vessel === 'temple' && !!V.Temple.virgo)) && !this.find();
  }

  public take(): void {
    if (!this.missing) return;
    this.return();
    const slot = slots.find(s => V.worn[s] && !V.worn[s].index && (s === 'handheld' || setup.clothes.handheld[V.worn.handheld.index]?.holdPosition !== 'idle_both'));
    if (slot) maplebirch.SugarCube.Wikifier.wikifyEval(`<<generalWear "${slot}" "${name}">>`);
    else window.selectWardrobe('wardrobe', 'return').handheld.push(clone(setup.clothes.handheld.find((item: HandItem) => item.name === name)));
  }

  public return(): void {
    if (this.find(true)) maplebirch.get('Equipment')?.hands.refresh();
  }
}
