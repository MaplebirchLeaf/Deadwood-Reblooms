import type Hands from './Hands';
import type { HandItem, HandSlot } from './Hands';

export const contents = 'deadwood_reblooms_contents';
export const loan = 'deadwood_reblooms_loan';

type Compartment = 'pocket' | 'bag';
type Slots = (CarriedItem | null)[];

interface CarriedItem extends HandItem {
  integrity: number;
  cursed?: number;
  temp?: number;
  [loan]?: string;
  outfitPrimary?: unknown;
  outfitSecondary?: unknown;
  [contents]?: Slots;
}

export interface CarryState {
  pockets: Slots;
  carry_moves?: { turn: number; moves: { compartment: Compartment; index: number; hand: HandSlot }[] };
}

const sizes: Record<string, number> = { backpack: 6, 'gym bag': 6, luggage: 8, 'vintage suitcase': 8, 'hiking backpack': 10, 'tactical backpack': 8 };
const hands: readonly HandSlot[] = ['handheld', 'handheld_left'];

export default class Carry {
  public readonly pockets = 3;

  public constructor(
    private readonly core: typeof maplebirch,
    private readonly held: Hands
  ) {}

  public get bag(): CarriedItem | undefined {
    return this.held.item('bookbag');
  }

  public size(bag: { name: string }): number {
    return sizes[bag.name] ?? 4;
  }

  public get slots(): number {
    const bag = this.bag;
    return bag ? this.size(bag) : 0;
  }

  public get room(): number {
    const bag = this.bag;
    return bag ? this.size(bag) - (bag[contents]?.filter(Boolean).length ?? 0) : 0;
  }

  public get visible(): boolean {
    const title = this.core.passage?.title;
    if (!title || !V.worn?.handheld || V.combat || V.replayScene || V.statFreeze || V.frozenValues || V.eventforced || V.nextPassage) return false;
    if (this.restricted || (!this.dressed && !this.bag && !this.core.passage.text.includes('<<wardrobe>>'))) return false;
    return !['Start', 'Start2', 'Orphanage Intro'].includes(title) && !/^(?:English Play (?:Prep|Act .+|Curtain Call(?: Early)?)|Gwylan Talk Clothes Halloween [234])$/.test(title);
  }

  public get ready(): boolean {
    return this.visible && this.held.canMove && !V.possessed && !V.nextPassageCheck && !Object.values(V.tryOn?.tryingOn ?? {}).some(Boolean);
  }

  private get restricted(): boolean {
    return ['prison', 'prison_beach', 'asylum'].includes(V.location) || !!(T.inWater || V.underwater || V.water) || /\b(?:Bath(?:e|ing)?|Shower(?:ing)?|Swim(?:ming)?|Sleep(?:ing)?)\b/.test(V.passage);
  }

  private get dressed(): boolean {
    return !!(V.worn.upper.index || V.worn.lower.index || V.worn.over_upper.index || V.worn.over_lower.index || V.worn.under_upper.index || V.worn.under_lower.index);
  }

  // 书包跟着实物走，换包、入柜都不共用格子。只查物品自身的类型。
  public owns(type: string): boolean {
    const matches = (item: CarriedItem | null) => !!item && item.type.indexOf(type) !== -1;
    return !!(V.Equipment?.pockets.some(matches) || this.bag?.[contents]?.some(matches));
  }

  public item(compartment: Compartment, index: number): CarriedItem | null {
    const slots = compartment === 'pocket' ? V.Equipment?.pockets : this.bag?.[contents];
    return slots?.[index] ?? null;
  }

  private stowable(item: CarriedItem, fishing: boolean): boolean {
    const model = setup.clothes.handheld[item.index];
    return (
      model?.name === item.name &&
      model.holdPosition !== 'idle_both' &&
      !item.cursed &&
      !item.temp &&
      !item[loan] &&
      !item.outfitPrimary &&
      !item.outfitSecondary &&
      !(fishing && item.type.indexOf('fishing_rod') !== -1) &&
      item.name !== 'spear of Virgo' &&
      !item.type.some(type => ['bookbag', 'event', 'asylum', 'prison'].includes(type))
    );
  }

  public target(compartment: Compartment, index: number, requested?: HandSlot): HandSlot | undefined {
    if (!this.ready || !Number.isInteger(index) || index < 0 || index >= (compartment === 'bag' ? this.slots : this.pockets)) return;

    // 原版在进入钓点时就生成下竿链接，离开后再换鱼竿。
    const fishing =
      V.passage.startsWith('Fishing ') ||
      ['Lake Fishing Rock', 'Moor', 'Beach', 'Mer Pier', 'Deadwood Reblooms Farm Sluice', 'Deadwood Reblooms Robin Fishing Date', 'Deadwood Reblooms Transport Fishing'].includes(V.passage);
    const incoming = this.item(compartment, index);
    if (incoming && !this.stowable(incoming, fishing)) return;
    // 赠送、拆布和拿取掸子的链接已经指明主手物品，仍可操作副手。
    const tower = V.passage === 'Bird Tower';
    const main = V.worn.handheld.name;
    const reserved = V.passage === 'Bird Tower Look' || (tower && (V.bird.duster || main === 'feather duster')) || (V.passage === 'Orphanage' && main.includes('balloon'));
    if (tower && V.bird.duster && incoming?.name === 'feather duster') return;
    // 取物先用空手。两手都能交换或收纳时优先主手，读档按当时实际操作的手还原。
    let target: HandSlot | undefined;
    for (const hand of hands) {
      if ((requested && hand !== requested) || (hand === 'handheld' && reserved)) continue;
      const worn = V.worn[hand];
      if (worn.index ? !this.stowable(worn, fishing) : !incoming) continue;
      if (incoming && !this.held.prepare(incoming, hand)) continue;
      if (!worn.index) return hand;
      target ??= hand;
    }
    return target;
  }

  // 只有战术包侧袋能在交战中取物。空手才能拿，不能把手里的物品塞回去。
  public quick(hand: HandSlot, take = false) {
    const bag = this.bag;
    if (bag?.name !== 'tactical backpack' || bag.integrity <= 0 || V.worn[hand].index || V.carried[hand].index || this.restricted || !this.dressed) return;
    const slots = bag[contents];
    const item = slots?.[0];
    if (!item || item.integrity <= 0 || item.type.indexOf('weapon') === -1 || !this.stowable(item, false) || !this.held.prepare(item, hand)) return;
    if (!take) return item;
    if (slots.length === 1) delete bag[contents];
    else slots[0] = null;
    this.held.hold(hand, item);
    window.resetClothingState(hand);
    this.held.refresh();
    return item;
  }

  public exchange(compartment: Compartment, index: number, wardrobe = false): boolean {
    const hand = this.move(compartment, index);
    if (!hand) return false;
    if (wardrobe) return true;

    // 衣柜重绘会更新整份快照。其他段落只记录换物顺序，读档时在正文结算后重放。
    const { State } = this.core.SugarCube;
    const equipment = (State.current!.variables.Equipment ??= { pockets: [] }) as CarryState;
    if (equipment.carry_moves?.turn !== State.turns) equipment.carry_moves = { turn: State.turns, moves: [] };
    equipment.carry_moves.moves.push({ compartment, index, hand });
    return true;
  }

  public restore(): boolean {
    const equipment = V.Equipment;
    if (!equipment?.carry_moves) return false;
    const { turn, moves } = equipment.carry_moves;
    delete equipment.carry_moves;
    if (turn !== this.core.SugarCube.State.turns) return false;
    let changed = false;
    for (const { compartment, index, hand } of moves) {
      if (this.move(compartment, index, hand)) changed = true;
    }
    return changed;
  }

  private move(compartment: Compartment, index: number, requested?: HandSlot): HandSlot | undefined {
    const hand = this.target(compartment, index, requested);
    if (!hand) return;
    const incoming = this.item(compartment, index) ?? clone(setup.clothes[hand][0]);
    const outgoing = V.worn[hand];
    const bag = compartment === 'bag' ? this.bag : undefined;
    const slots = bag ? (bag[contents] ??= []) : V.Equipment!.pockets;
    while (slots.length < index) slots.push(null);
    slots[index] = outgoing.name === 'naked' ? null : outgoing;
    // 保留中间的空位，避免战术包其他物品自动移到快取格。
    while (slots.at(-1) === null) slots.pop();
    if (bag && !slots.length) delete bag[contents];
    this.held.hold(hand, incoming);
    window.resetClothingState(hand);
    this.held.refresh();
    // 从另一只手存入书包时，试衣前的书包副本也要同步。
    if (V.tryOn?.autoReset === false) for (const slot of hands) V.tryOn.ownedStored[slot] = clone(V.worn[slot]);
    return hand;
  }
}
