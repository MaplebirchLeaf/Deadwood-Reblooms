// ./src/modules/LifeSimulation/Casino/ThreeCard.ts

import Random from '../../DeadwoodReblooms/Random';
import { DEFAULT_CARD_TRICK_STATE, DEFAULT_CASINO_OPTIONS, type CardTrickState, type ThreeCardOptions } from '../../constants/casino';
import type { PlayingCard } from './Blackjack';
import { compareHands, compareThreeCardHands, threeCardRank } from './Poker';

interface ThreeSeat {
  name: string;
  cards: PlayingCard[];
  seen: boolean;
  folded: boolean;
  total: number;
}

export interface ThreeCardState {
  trick: CardTrickState;
  phase: 'ready' | 'player' | 'done';
  ante: number;
  table_size: number;
  stake: number;
  rounds: number;
  seats: ThreeSeat[];
  winners: number[];
  payout: number;
  paid: boolean;
  fee: number;
  log: { seat: number; action: string; amount: number }[];
  compared: number[];
  showdown: boolean;
}

export const DEFAULT_THREE_CARD_STATE: ThreeCardState = {
  trick: clone(DEFAULT_CARD_TRICK_STATE),
  phase: 'ready',
  ante: DEFAULT_CASINO_OPTIONS.threeCard.antes[0],
  table_size: 6,
  stake: DEFAULT_CASINO_OPTIONS.threeCard.antes[0],
  rounds: 0,
  seats: [],
  winners: [],
  payout: 0,
  paid: true,
  fee: 0,
  log: [],
  compared: [],
  showdown: false
};

class ThreeCard {
  public constructor(
    private readonly core: typeof maplebirch,
    public readonly options: ThreeCardOptions = DEFAULT_CASINO_OPTIONS.threeCard
  ) {}

  public get antes(): readonly number[] {
    return this.options.antes;
  }

  public get tableSize(): number {
    return this.state.table_size;
  }

  public set tableSize(size: number) {
    if (this.state.phase !== 'player' && this.options.seats.includes(size)) Object.assign(this.state, clone(DEFAULT_THREE_CARD_STATE), { ante: this.ante, stake: this.ante, table_size: size });
  }

  public get funds(): number {
    return this.core.get('LifeSimulation')!.casino.chips;
  }

  public handRank(index: number): number {
    return threeCardRank(this.state.seats[index].cards)[0];
  }

  public get state(): ThreeCardState {
    return V.LifeSimulation.casino.three_card;
  }

  public get available(): boolean {
    return !!this.core.get('LifeSimulation')?.casino.available;
  }

  public get pot(): number {
    return this.state.seats.reduce((total, seat) => total + seat.total, 0);
  }

  public get callCost(): number {
    return this.state.stake * (this.state.seats[0]?.seen ? 2 : 1);
  }

  public get compareCost(): number {
    return this.callCost * 2;
  }

  public get canStart(): boolean {
    return this.available && this.state.phase !== 'player' && this.antes.includes(this.state.ante) && this.funds >= this.state.ante;
  }

  public get canAct(): boolean {
    return this.available && this.state.phase === 'player';
  }

  public get canRaise(): boolean {
    return this.canAct && this.state.stake < this.state.ante * 8 && this.funds >= this.callCost * 2;
  }

  public get ante(): number {
    return this.state.ante;
  }

  public set ante(ante: number) {
    if (this.state.phase !== 'player' && this.antes.includes(ante) && Number.isSafeInteger(ante) && ante > 0)
      Object.assign(this.state, clone(DEFAULT_THREE_CARD_STATE), { ante, stake: ante, table_size: this.tableSize });
  }

  public start(): boolean {
    if (!this.canStart) return false;
    const state = this.state,
      deck = Random.current.shuffle(window.deck());
    const size = this.tableSize;
    if (!this.options.seats.includes(size)) return false;
    Object.assign(state, clone(DEFAULT_THREE_CARD_STATE), { phase: 'player', ante: state.ante, stake: state.ante, table_size: size, paid: false });
    state.seats = Array.from({ length: size }, (_, index) => ({
      name: index === 0 ? 'player' : index === 1 ? (this.core.get('LifeSimulation')!.casino.tableGuest ?? 'regular') : `guest_${index}`,
      cards: [],
      seen: false,
      folded: false,
      total: state.ante
    }));
    for (let round = 0; round < 3; round++) for (const seat of state.seats) seat.cards.push(deck.shift()!);
    return true;
  }

  /** 返回本次需从筹码账户扣除的金额，-1 表示拒绝操作，0 可为免费查看。 */
  public act(action: 'look' | 'call' | 'raise' | 'compare' | 'fold', target = 1): number {
    if (!this.canAct) return -1;
    const state = this.state,
      player = state.seats[0];
    if (action === 'look') {
      if (player.seen) return -1;
      player.seen = true;
      return 0;
    }
    if (action === 'fold') {
      player.folded = true;
      state.log.push({ seat: 0, action, amount: 0 });
      this.finish();
      return 0;
    }
    if (!['call', 'raise', 'compare'].includes(action)) return -1;
    const cost = action === 'call' ? this.callCost : this.callCost * 2;
    if (this.funds < cost || (action === 'raise' && !this.canRaise)) return -1;
    if (action === 'compare' && (!player.seen || !Number.isInteger(target) || target <= 0 || target >= state.seats.length || state.seats[target].folded)) return -1;
    player.total += cost;
    if (action === 'raise') state.stake *= 2;
    state.log.push({ seat: 0, action, amount: cost });
    if (action === 'compare') {
      const other = state.seats[target];
      const wins = compareThreeCardHands(threeCardRank(player.cards), threeCardRank(other.cards)) > 0;
      (wins ? other : player).folded = true;
      state.compared.push(target);
      if (!wins || state.seats.filter(seat => !seat.folded).length === 1) {
        this.finish();
        return cost;
      }
    }
    this.opponents();
    return cost;
  }

  private opponents(): void {
    const state = this.state;
    state.rounds++;
    for (let i = 1; i < state.seats.length; i++) {
      const seat = state.seats[i];
      if (seat.folded) continue;
      const distracted = state.trick.distracted === i;
      if (distracted) state.trick.distracted = null;
      if (!seat.seen && !distracted && Random.current.roll(1, 100) <= 55) seat.seen = true;
      const rank = seat.seen ? threeCardRank(seat.cards) : null;
      const roll = Random.current.roll(1, 100);
      if (rank && rank[0] === 0 && state.stake > state.ante && roll > 45) {
        seat.folded = true;
        state.log.push({ seat: i, action: 'fold', amount: 0 });
        continue;
      }
      // 已看牌的客人也会主动比牌：按自己的牌决定是否挑战，先付注，再判定对手。
      const targets = state.seats.flatMap((other, index) => (index !== i && !other.folded ? [index] : []));
      if (!distracted && rank && state.rounds >= 2 && roll < 12 && targets.length) {
        const target = targets[Random.current.roll(0, targets.length - 1)];
        const cost = state.stake * 4;
        seat.total += cost;
        state.log.push({ seat: i, action: 'compare', amount: cost });
        const wins = compareThreeCardHands(rank, threeCardRank(state.seats[target].cards)) > 0;
        state.seats[wins ? target : i].folded = true;
        if (target === 0) state.compared.push(i);
        if (state.seats[0].folded || state.seats.filter(other => !other.folded).length === 1) break;
        continue;
      }
      const raise = !distracted && state.stake < state.ante * 8 && roll < (rank && rank[0] >= 2 ? 22 : 6);
      if (raise) state.stake *= 2;
      const cost = state.stake * (seat.seen ? 2 : 1);
      seat.total += cost;
      state.log.push({ seat: i, action: raise ? 'raise' : 'call', amount: cost });
    }
    if (state.seats[0].folded || state.seats.filter(seat => !seat.folded).length === 1 || state.rounds >= 10) {
      state.showdown = state.rounds >= 10;
      this.finish();
    }
  }

  private finish(): void {
    const state = this.state,
      active = state.seats.flatMap((seat, i) => (seat.folded ? [] : [i]));
    const ranks = state.seats.map(seat => threeCardRank(seat.cards));
    // 多人摊牌先淘汰被克制的豹子，再按常规牌型结算，避免 235、豹子和对子形成循环。
    const eligible = active.filter(index => ranks[index][0] !== 5 || !active.some(other => compareThreeCardHands(ranks[other], ranks[index]) > 0));
    state.winners = eligible.filter(index => eligible.every(other => compareHands(ranks[index], ranks[other]) >= 0));
    state.fee = Math.min(Math.floor(this.pot * 0.05), state.ante * 3);
    state.payout = state.winners.includes(0) ? Math.ceil((this.pot - state.fee) / state.winners.length) : 0;
    state.phase = 'done';
  }

  public collectPayout(): number {
    const state = this.state;
    if (state.phase !== 'done' || state.paid) return 0;
    state.paid = true;
    this.core.get('LifeSimulation')?.casino.record('three_card', state.seats[0].total, state.payout);
    const rank = threeCardRank(state.seats[0].cards);
    if (
      state.winners.includes(0) &&
      rank[0] === 0 &&
      state.seats.some((seat, index) => {
        if (index === 0 || (!state.compared.includes(index) && !(state.showdown && !seat.folded))) return false;
        const other = threeCardRank(seat.cards);
        return other[0] === 5 && compareThreeCardHands(rank, other) > 0;
      })
    )
      this.core.SugarCube.Wikifier.wikifyEval('<<earnFeat "Deadwood Giant Killer">>');
    return state.payout;
  }

  public leave(): number {
    if (this.state.phase === 'player') {
      this.state.seats[0].folded = true;
      this.finish();
    }
    return this.collectPayout();
  }
}

export default ThreeCard;
