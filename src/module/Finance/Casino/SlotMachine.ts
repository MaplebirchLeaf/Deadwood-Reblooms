import { casino } from './Options';

const { symbols: slotSymbols, stake } = casino.slots;

export interface SlotMachineState {
  reels: [number, number, number];
  payout: number;
  played: boolean;
}

/** 三轴独立等概率。三个相同图案优先于双樱桃退本。 */
function slotPayout(reels: readonly number[]): number {
  if (reels.length !== 3 || reels.some(index => !Number.isInteger(index) || index < 0 || index >= slotSymbols.length)) return 0;
  if (reels.every(index => index === reels[0])) return slotSymbols[reels[0]].payout;
  return reels.filter(index => index === 0).length === 2 ? stake : 0;
}

export default class SlotMachine {
  public readonly rules = casino.slots;
  public animateNext = false;

  public get state(): SlotMachineState {
    return V.Finance.casino.slots;
  }

  public get available(): boolean {
    if (V.location === 'deadwood_reblooms_casino') return maplebirch.get('Finance')!.casino.available;
    return V.location === 'arcade' && (Time.dayState === 'day' || Time.dayState === 'dusk') && Time.hour !== 21 && V.exposed <= 0 && V.stress < V.stressmax && V.combat !== 1;
  }

  public get funds(): number {
    return V.location === 'deadwood_reblooms_casino' ? maplebirch.get('Finance')!.casino.chips : V.money;
  }

  public get canPlay(): boolean {
    return this.available && this.funds >= stake * 100;
  }

  /** 这里只确定结果，钱和时间由原版宏结算，动画不接触存档。 */
  public spin(): boolean {
    if (!this.canPlay) return false;
    const reels: SlotMachineState['reels'] = [
      maplebirch.get('DeadwoodReblooms')!.random.int(0, slotSymbols.length - 1),
      maplebirch.get('DeadwoodReblooms')!.random.int(0, slotSymbols.length - 1),
      maplebirch.get('DeadwoodReblooms')!.random.int(0, slotSymbols.length - 1)
    ];
    this.state.reels = reels;
    this.state.payout = slotPayout(reels);
    this.state.played = true;
    if (V.location === 'deadwood_reblooms_casino') maplebirch.get('Finance')!.casino.record('slots', stake * 100, this.state.payout * 100);
    this.animateNext = true;
    return true;
  }
}
