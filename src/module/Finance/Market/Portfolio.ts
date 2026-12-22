import type { FinanceState } from '../../Finance';
import Securities, { type Security } from './Securities';

export default class Portfolio {
  private readonly reserved = new Map<string, number>();

  public constructor(
    public readonly state: FinanceState,
    public readonly catalog: readonly Security[],
    private readonly day: number
  ) {
    const pledge = state.bank.loan_pledge;
    if (pledge) this.reserved.set(pledge.symbol, pledge.shares);
    for (const order of state.brokerage.orders.active) {
      if (order.side === 'sell') this.reserved.set(order.symbol, (this.reserved.get(order.symbol) ?? 0) + order.shares);
    }
  }

  public position(symbol: string, release = 0) {
    const held = this.state.brokerage.holdings[symbol] ?? 0;
    const settled = Securities.settled(this.state, symbol, this.day);
    const locked = Math.max(0, (this.reserved.get(symbol) ?? 0) - release);
    return { held, settled, sellable: Math.max(0, settled - locked) };
  }

  public check(symbol: string, shares: number, release = 0) {
    const { held, settled, sellable } = this.position(symbol, release);
    if (shares > held) return 'insufficient-shares';
    if (shares > settled) return 'unsettled-shares';
    if (shares > sellable) return 'reserved-shares';
    return 'ok';
  }

  public get voting(): number {
    const total = this.state.market.shares.AVY?.total ?? 0;
    return total > 0 ? Securities.settled(this.state, 'AVY', this.day) / total : 0;
  }

  public get supply() {
    return Securities.supply(this.state, this.catalog);
  }
}
