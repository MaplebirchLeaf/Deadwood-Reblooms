import type Hands from './Hands';
import type { HandSlot } from './Hands';
import { seaFishing } from '../Transport/Sea';

type Compartment = 'pocket' | 'bag';
type Slots = (CarriedItem | null)[];

interface CarriedItem {
  name: string;
  index: number;
  slot: HandSlot;
  type: string[];
  cursed?: number;
  temp?: number;
  outfitPrimary?: unknown;
  outfitSecondary?: unknown;
  deadwood_reblooms_contents?: Slots;
}

export interface CarryState {
  pockets: Slots;
  carry_moves?: { turn: number; moves: { compartment: Compartment; index: number; hand: HandSlot }[] };
}

const capacity = { pocket: 3, bag: 4 };
const hands: readonly HandSlot[] = ['handheld', 'handheld_left'];

export default class Carry {
  public constructor(
    private readonly core: typeof maplebirch,
    private readonly held: Hands
  ) {}

  public get bag(): CarriedItem | undefined {
    return this.held.item('bookbag');
  }

  public get visible(): boolean {
    const title = this.core.passage?.title;
    if (!title || !V.worn?.handheld || V.combat || V.replayScene || V.statFreeze || V.frozenValues || V.eventforced || V.nextPassage) return false;
    return !['Start', 'Start2', 'Orphanage Intro'].includes(title) && !/^English Play (?:Prep|Act .+|Curtain Call(?: Early)?)$/.test(title);
  }

  public get ready(): boolean {
    return (
      !!V.Equipment &&
      this.visible &&
      this.held.canMove &&
      !V.possessed &&
      !V.nextPassageCheck &&
      V.location !== 'prison' &&
      V.location !== 'asylum' &&
      !Object.values(V.tryOn?.tryingOn ?? {}).some(Boolean)
    );
  }

  public count(compartment: Compartment): number {
    return capacity[compartment];
  }

  public item(compartment: Compartment, index: number): CarriedItem | null {
    const slots = compartment === 'pocket' ? V.Equipment?.pockets : this.bag?.deadwood_reblooms_contents;
    return slots?.[index] ?? null;
  }

  /** 收入独立手持物，包、套装部件和借用的道具继续走原版存取。 */
  private stowable(item: CarriedItem, atFishingSpot: boolean): boolean {
    const model = setup.clothes.handheld[item.index];
    return (
      model?.name === item.name &&
      model.holdPosition !== 'idle_both' &&
      !item.cursed &&
      !item.temp &&
      !item.outfitPrimary &&
      !item.outfitSecondary &&
      !(atFishingSpot && Array.prototype.includes.call(item.type, 'fishing_rod')) &&
      !['bookbag', 'event', 'asylum', 'prison'].some(type => Array.prototype.includes.call(item.type, type))
    );
  }

  public targets(compartment: Compartment, index: number): HandSlot[] {
    if (!this.ready || !Number.isInteger(index) || index < 0 || index >= this.count(compartment)) return [];
    if (compartment === 'bag' && !this.bag) return [];

    // 原版在进入钓点时生成下竿链接，鱼竿留到离开钓点再换。
    const atFishingSpot = V.passage?.startsWith('Fishing ') || ['Lake Fishing Rock', 'Moor', 'Beach', 'Mer Pier', 'Deadwood Reblooms Farm Sluice', seaFishing.passage].includes(V.passage);
    const incoming = this.item(compartment, index);
    if (incoming && !this.stowable(incoming, atFishingSpot)) return [];
    return hands.filter(hand => {
      const worn: CarriedItem | undefined = V.worn?.[hand];
      if (!worn || (worn.name === 'naked' ? !incoming : !this.stowable(worn, atFishingSpot))) return false;
      return !incoming || this.held.prepare(incoming, hand);
    });
  }

  public exchange(compartment: Compartment, index: number, hand: HandSlot): boolean {
    const { State } = this.core.SugarCube;
    const entry = State.current?.variables;
    if (!entry || !this.move(compartment, index, hand)) return false;

    // 读档从段落入口重演。入口快照只保存换物记录，正文仍按原版顺序结算。
    const equipment = (entry.Equipment ??= { pockets: [] }) as CarryState;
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

  private move(compartment: Compartment, index: number, hand: HandSlot): boolean {
    if (!this.targets(compartment, index).includes(hand)) return false;
    const incoming = this.item(compartment, index) ?? clone(setup.clothes[hand][0]);
    const outgoing = V.worn[hand];
    const slots = compartment === 'pocket' ? V.Equipment!.pockets : (this.bag!.deadwood_reblooms_contents ??= []);
    slots[index] = outgoing.name === 'naked' ? null : outgoing;
    this.held.hold(hand, incoming);
    window.resetClothingState(hand);
    this.held.refresh();
    if (V.tryOn?.autoReset === false) for (const slot of hands) V.tryOn.ownedStored[slot] = clone(V.worn[slot]);
    return true;
  }
}
