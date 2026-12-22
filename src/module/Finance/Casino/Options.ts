import source from '@/assets/Finance/casino.yaml';
import defaults from '../Defaults';

/** 金额统一使用便士，配置只决定档位，不写入正在进行的牌局。 */
export interface BlackjackOptions {
  bets: readonly number[];
  outside_limit: number;
}

export interface ThreeCardOptions {
  antes: readonly number[];
  seats: readonly number[];
}

export interface HoldemOptions {
  buy_ins: readonly number[];
  salon_buy_ins: readonly number[];
  seats: readonly number[];
  /** 买入金额与大盲的比值，小盲为大盲的一半。 */
  big_blind_divisor: number;
}

/** 每手牌只尝试一次小动作，公开线索与分心只属于当前手牌。 */
export interface CardTrickState {
  used: boolean;
  opponent: string;
  peeked: number | null;
  distracted: number | null;
  result: '' | 'peek' | 'distract' | 'miss' | 'noticed' | 'caught' | 'refused';
}

export const DEFAULT_CARD_TRICK_STATE = defaults.casino.holdem.trick;

export interface CasinoOptions {
  cardsharp_peeks: number;
  denominations: readonly number[];
  exchanges: readonly number[];
  blackjack: BlackjackOptions;
  three_card: ThreeCardOptions;
  holdem: HoldemOptions;
  slots: { stake: number; big_win: number; symbols: { image: string; name: [string, string]; payout: number }[] };
  sic_bo: { bets: number[]; limit: number; even_money: number; any_triple: number; exact_triple: number; totals: number[]; reroll_chance: number };
}

const rules = maplebirch.yaml.load(source) as CasinoOptions;
export const casino = { ...rules, exchanges: [...rules.exchanges, ...rules.holdem.salon_buy_ins] };
