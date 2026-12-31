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

  public get owned(): boolean {
    return this.find();
  }

  public get missing(): boolean {
    return (V.spear_vessel === 'held' || (V.spear_vessel === 'temple' && !!V.Temple.virgo)) && !this.owned;
  }

  public take(): void {
    if (!this.missing) return;
    this.return();
    const slot = slots.find(s => {
      if (!V.worn[s] || V.worn[s].index || V.carried[s]?.index) return false;
      if (s === 'handheld') return !pcAreArmsBound('right');
      return !pcAreArmsBound('left') && setup.clothes.handheld[V.worn.handheld.index]?.holdPosition !== 'idle_both';
    });
    if (slot) maplebirch.SugarCube.Wikifier.wikifyEval(`<<generalWear "${slot}" "${name}">>`);
    let spear = slot && V.worn[slot];
    if (spear?.name !== name) {
      spear = clone(setup.clothes.handheld.find((item: HandItem) => item.name === name));
      window.selectWardrobe('wardrobe', 'return').handheld.push(spear);
    }
    // 祭坛取回和神殿补领取的是同一把矛，入手或入柜后才清掉寄存的耐久。
    const cell = V.Temple.captivity;
    if (cell.spear) {
      spear.integrity = cell.spear;
      cell.spear = 0;
    }
  }

  public return(): void {
    if (this.find(true)) maplebirch.get('Equipment')?.hands.refresh();
  }
}
