export type HandSlot = 'handheld' | 'handheld_left';
export type HandItem = { name: string; type: string[]; index: number; slot: HandSlot; holdPosition?: string };

export function isHand(slot: string): slot is HandSlot {
  return slot === 'handheld' || slot === 'handheld_left';
}

const capabilities = new Set(['bookbag', 'rainproof', 'shade', 'maid', 'fishing_rod']);

// 原版只查主手的 type。只扩展当前手中物品的查询，换下后同一件物品立即恢复自己的标签。
function includes(this: string[], type: string, start?: number): boolean {
  if (Array.prototype.includes.call(this, type, start)) return true;
  if (!capabilities.has(type)) return false;
  const other = this === V.worn.handheld.type ? V.worn.handheld_left : this === V.carried.handheld.type ? V.carried.handheld_left : null;
  return !!other && Array.prototype.includes.call(other.type, type, start);
}

export default class Hands {
  public refresh(): void {
    if (V.worn?.handheld_left) delete V.worn.handheld_left.holdPosition;
    for (const item of [V.worn?.handheld, V.carried?.handheld]) {
      if (item?.type && item.type.includes !== includes) item.type = Object.defineProperty([...item.type], 'includes', { value: includes, configurable: true, writable: true });
    }
  }

  public get canMove(): boolean {
    return !V.combat && !V.replayScene && !V.statFreeze && !V.frozenValues && !pcAreArmsBound('any');
  }

  public get canSwap(): boolean {
    const { handheld: main, handheld_left: off } = V.worn;
    return !!(main.index || off.index) && !main.cursed && !off.cursed && setup.clothes.handheld[main.index]?.holdPosition !== 'idle_both' && this.canMove;
  }

  private compatible(item: HandItem, other: HandItem): boolean {
    if (!other.index || !item.index) return true;
    if (item.name === other.name || [item, other].some(piece => setup.clothes.handheld[piece.index]?.holdPosition === 'idle_both')) return false;
    return !item.type.some(type => capabilities.has(type) && other.type.indexOf(type) !== -1);
  }

  public prepare(item: HandItem, slot: HandSlot, keep = false): boolean {
    const other = V.worn[slot === 'handheld' ? 'handheld_left' : 'handheld'];
    if (slot === 'handheld_left' && setup.clothes.handheld[item.index]?.holdPosition === 'idle_both') return false;
    if (!this.compatible(item, other)) return false;
    if (keep && !other.index && this.canSwap && this.compatible(item, V.worn[slot])) this.swap();
    return true;
  }

  // 只改所在槽和持物姿势，保留这件物品的染色、耐久和包内物品。
  private place(item: HandItem, slot: HandSlot): HandItem {
    item.slot = slot;
    const position = setup.clothes.handheld[item.index]?.holdPosition;
    if (slot === 'handheld' && position) item.holdPosition = position;
    else delete item.holdPosition;
    return item;
  }

  public hold(slot: HandSlot, item: HandItem): void {
    V.worn[slot] = this.place(item, slot);
  }

  public swap(): boolean {
    if (!this.canSwap) return false;
    const main = V.worn.handheld;
    this.hold('handheld', V.worn.handheld_left);
    this.hold('handheld_left', main);
    this.refresh();
    return true;
  }

  public store(start = 0, wardrobe = window.selectWardrobe()): void {
    for (const item of wardrobe.handheld_left.splice(start)) wardrobe.handheld.push(this.place(item, 'handheld'));
  }

  public collect(): void {
    for (const wardrobe of [V.wardrobe, ...Object.values(V.wardrobes)]) {
      if (wardrobe.handheld_left?.length) this.store(0, wardrobe);
    }
  }

  public return(item: HandItem): void {
    const wardrobe = window.selectWardrobe(window.clothesReturnLocation(item), 'return');
    wardrobe.handheld.push(this.place(item, 'handheld'));
  }

  // 只临时分出副手同名物品，让原版套装逻辑挑选配色和图案。
  public select<T>(name: string, wear: () => T): T {
    const { handheld, handheld_left } = window.selectWardrobe();
    for (let i = handheld.length - 1; i >= 0; i--) {
      const item = handheld[i];
      if (item.name !== name) continue;
      handheld.splice(i, 1);
      handheld_left.unshift(this.place(item, 'handheld_left'));
    }
    try {
      return wear();
    } finally {
      this.store();
      this.refresh();
    }
  }

  public describe(type: string) {
    const { handheld, handheld_left } = V.worn;
    const item = this.item(type) ?? (handheld.index ? handheld : handheld_left);
    return { name: item.name, cn_name_cap: item.cn_name_cap ?? setup.clothes.handheld[item.index]?.cn_name_cap ?? item.name, type: item.type };
  }

  public item(type: string, where: 'worn' | 'carried' = 'worn') {
    const clothes = V[where];
    return [clothes.handheld, clothes.handheld_left].find(item => item?.index && item.type.indexOf(type) !== -1);
  }
}
