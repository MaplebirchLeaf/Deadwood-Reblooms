import { casino } from './Options';
import type Casino from '../Casino';

const diceRules = casino.sic_bo;

/** 赔率均为净赢倍数，结算另退本金，本桌不使用随机倍率。 */
export const sicBoBets = [
  ...['small', 'big', 'odd', 'even'].map(key => ({ key, odds: diceRules.even_money })),
  { key: 'triple', odds: diceRules.any_triple },
  ...Array.from({ length: 6 }, (_, i) => ({ key: `triple_${i + 1}`, odds: diceRules.exact_triple })),
  ...Array.from({ length: 6 }, (_, i) => ({ key: `single_${i + 1}`, odds: 0 })),
  ...diceRules.totals.map((odds, i) => ({ key: `total_${i + 4}`, odds }))
];

export interface SicBoState {
  bets: Record<string, number>;
  dice: number[];
  stake: number;
  payout: number;
}

export default class SicBo {
  public animateNext = false;
  public readonly bets = sicBoBets;
  public readonly limit = diceRules.limit;

  public constructor(private readonly casino: Casino) {}

  public get state(): SicBoState {
    return this.casino.state.sic_bo;
  }

  public get stake(): number {
    return Object.values(this.state.bets).reduce((sum, amount) => sum + amount, 0);
  }

  public get canRoll(): boolean {
    return this.casino.available && !V.replayScene && !V.statFreeze && !V.possessed && this.stake > 0 && this.stake <= this.limit && this.casino.chips >= this.stake;
  }

  /** 布置赌注时不扣筹码，重复选择同一格撤回，开骰后一次扣付并清空布局。 */
  public place(key: string, amount: number): boolean {
    if (!this.casino.available || V.replayScene || V.statFreeze || V.possessed || !sicBoBets.some(bet => bet.key === key) || !diceRules.bets.includes(amount)) return false;
    if (this.state.bets[key] === amount) delete this.state.bets[key];
    else {
      if (this.stake - (this.state.bets[key] ?? 0) + amount > Math.min(this.limit, this.casino.chips)) return false;
      this.state.bets[key] = amount;
    }
    return true;
  }

  /** 单点按出现次数净赢 1/2/3 倍，豹子使大小、单双全部输，合计点数照常结算。 */
  public roll(tell?: 'small' | 'big'): boolean {
    if (!this.canRoll) return false;
    const rollDice = (): number[] => Array.from({ length: 3 }, () => maplebirch.get('DeadwoodReblooms')!.random.int(1, 6));
    let dice = rollDice();
    if (tell === 'small' || tell === 'big') {
      const matchesTell = (d: number[]): boolean => {
        const sum = d.reduce((s, v) => s + v, 0);
        const isTriple = d.every(v => v === d[0]);
        return !isTriple && (tell === 'small' ? sum <= 10 : sum >= 11);
      };
      if (!matchesTell(dice) && maplebirch.get('DeadwoodReblooms')!.random.int(1, 100) <= diceRules.reroll_chance) {
        dice = rollDice();
      }
    }
    const total = dice.reduce((sum, value) => sum + value, 0);
    const triple = dice.every(value => value === dice[0]);
    const stake = this.stake;
    let payout = 0;
    for (const { key, odds } of sicBoBets) {
      const amount = this.state.bets[key] ?? 0;
      const [kind, value] = key.split('_');
      if (kind === 'single') {
        const count = dice.filter(die => die === Number(value)).length;
        if (count) payout += amount * (count + 1);
      } else {
        const won =
          kind === 'total'
            ? total === Number(value)
            : kind === 'triple'
              ? triple && (value === undefined || dice[0] === Number(value))
              : !triple && (key === 'small' ? total <= 10 : key === 'big' ? total >= 11 : key === 'odd' ? total % 2 === 1 : total % 2 === 0);
        if (won) payout += amount * (odds + 1);
      }
    }
    if (!this.casino.adjustChips(payout - stake)) return false;
    Object.assign(this.state, { bets: {}, dice, stake, payout });
    this.casino.record('sic_bo', stake, payout);
    this.animateNext = true;
    return true;
  }
}
