import { trading } from '../Rules';
import Finance, { type FinanceResult } from '../../Finance';
import type Market from './Market';
import Securities from './Securities';

type OrderSide = 'buy' | 'sell';
type CloseReason = 'filled' | 'cancelled' | 'expired';
export type OrderResult = FinanceResult | 'order-limit' | 'order-unavailable' | 'reserved-shares';

export interface LimitOrder {
  id: number;
  side: OrderSide;
  symbol: string;
  shares: number;
  limit: number;
  reserve: number;
  placed_day: number;
  expiry_day: number;
}

type ClosedOrder = Omit<LimitOrder, 'reserve'> & { reason: CloseReason; day: number; price: number | null };

export interface OrderState {
  next_id: number;
  last_session: number;
  active: LimitOrder[];
  history: ClosedOrder[];
  notice: OrderResult | 'placed' | 'cancelled' | null;
}

export default class Orders {
  public readonly terms = trading.orders;
  public constructor(
    private readonly finance: Finance,
    private readonly market: Market,
    private readonly fill: (order: LimitOrder, day: number) => number | null
  ) {}

  public place(side: OrderSide, symbol: string, amount: unknown, pounds: unknown): OrderResult {
    if (!this.canManage) return 'market-closed';
    if (side !== 'buy' && side !== 'sell') return 'invalid-amount';
    if (symbol === 'ALF' || symbol === 'RDS') return 'share-limit';
    const day = Finance.day;
    this.market.advance(day);
    const portfolio = this.market.portfolio(day);
    const { brokerage } = portfolio.state;
    if (!brokerage.opened) return 'brokerage-required';
    if (!portfolio.catalog.some(item => item.symbol === symbol)) return 'unknown-security';
    if (brokerage.orders.active.length >= this.terms.limit) return 'order-limit';
    const shares = Number(amount);
    const limit = Math.round(Number(pounds) * 100);
    const value = limit * shares;
    if (!Number.isSafeInteger(shares) || shares <= 0 || !Number.isSafeInteger(value) || limit <= 0) return 'invalid-amount';
    const reserve = side === 'buy' ? value + this.market.fee(value) : 0;
    if (!Number.isSafeInteger(reserve)) return 'invalid-amount';
    if (brokerage.cash < reserve) return 'insufficient-brokerage';
    if (side === 'sell') {
      const result = portfolio.check(symbol, shares);
      if (result !== 'ok') return result;
    }
    let expiry_day = day;
    for (let session = 0; session < this.terms.sessions; session++) expiry_day = Securities.nextTradingDay(expiry_day);
    brokerage.cash -= reserve;
    brokerage.orders.active.push({ id: brokerage.orders.next_id++, side, symbol, shares, limit, reserve, placed_day: day, expiry_day });
    return 'ok';
  }

  public cancel(id: number): OrderResult {
    if (!this.canManage) return 'market-closed';
    const day = Finance.day;
    this.market.advance(day);
    const order = V.Finance.brokerage.orders.active.find(item => item.id === id);
    if (!order) return 'order-unavailable';
    this.close(order, 'cancelled', day);
    return 'ok';
  }

  public advance(day: number): void {
    const state = V.Finance.brokerage.orders;
    if (V.frozenValues || !state.active.length || day <= state.last_session || !Securities.tradingDay(day)) return;
    const date = new DateTime(Time.startDate).addDays(day);
    const opens = new DateTime(date.year, date.month, date.day, 9);
    if (Time.date.timeStamp < opens.timeStamp) return;
    state.last_session = day;
    for (const order of state.active.slice()) {
      if (order.placed_day >= day) continue;
      const price = day <= order.expiry_day ? this.fill(order, day) : null;
      if (price !== null) this.close(order, 'filled', day, price);
      else if (day >= order.expiry_day) this.close(order, 'expired', day);
    }
  }

  private get canManage(): boolean {
    return this.finance.open && !V.replayScene && !V.statFreeze && !V.frozenValues && Finance.day >= V.Finance.market.day;
  }

  private close(order: LimitOrder, reason: CloseReason, day: number, price: number | null = null): void {
    const { brokerage } = V.Finance;
    const state = brokerage.orders;
    state.active.splice(state.active.indexOf(order), 1);
    if (reason !== 'filled') brokerage.cash += order.reserve;
    const { reserve: _reserve, ...details } = order;
    state.history.unshift({ ...details, reason, day, price });
    if (reason !== 'cancelled') {
      const { id, side, symbol, shares } = order;
      this.finance.notify?.({ day, topic: 'order', data: { id, side, symbol, shares, price } });
    }
    if (state.history.length > this.terms.history) state.history.length = this.terms.history;
  }
}
