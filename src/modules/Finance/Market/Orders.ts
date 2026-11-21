import type Finance from '../../Finance';
import type { FinanceResult } from '../../Finance';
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

const sessions = 5;
const orderLimit = 20;
const historyLimit = 10;

export default class Orders {
  public static readonly defaults: OrderState = { next_id: 1, last_session: -1, active: [], history: [], notice: null };

  public constructor(
    private readonly finance: Finance,
    private readonly market: Market,
    private readonly fill: (order: LimitOrder, day: number) => number | null
  ) {}

  public get state(): OrderState {
    return this.finance.state.brokerage.orders;
  }

  public reserved(symbol: string): number {
    return this.state.active.reduce((total, order) => total + (order.side === 'sell' && order.symbol === symbol ? order.shares : 0), 0);
  }

  public place(side: OrderSide, symbol: string, amount: unknown, pounds: unknown): OrderResult {
    if (!this.canManage) return 'market-closed';
    if (side !== 'buy' && side !== 'sell') return 'invalid-amount';
    if (symbol === 'ALF' || symbol === 'RDS') return 'share-limit';
    const day = this.market.day;
    this.market.advance(day);
    const { brokerage } = this.finance.state;
    if (!brokerage.opened) return 'brokerage-required';
    if (!this.market.catalog.some(item => item.symbol === symbol)) return 'unknown-security';
    if (this.state.active.length >= orderLimit) return 'order-limit';
    const shares = Number(amount);
    const limit = Math.round(Number(pounds) * 100);
    const value = limit * shares;
    if (!Number.isSafeInteger(shares) || shares <= 0 || !Number.isSafeInteger(value) || limit <= 0) return 'invalid-amount';
    const reserve = side === 'buy' ? value + this.market.fee(value) : 0;
    if (!Number.isSafeInteger(reserve)) return 'invalid-amount';
    if (brokerage.cash < reserve) return 'insufficient-brokerage';
    if (side === 'sell') {
      const result = this.market.canSell(symbol, shares, day);
      if (result !== 'ok') return result;
    }
    let expiry_day = day;
    for (let session = 0; session < sessions; session++) expiry_day = Securities.nextTradingDay(expiry_day);
    brokerage.cash -= reserve;
    this.state.active.push({ id: this.state.next_id++, side, symbol, shares, limit, reserve, placed_day: day, expiry_day });
    return 'ok';
  }

  public cancel(id: number): OrderResult {
    if (!this.canManage) return 'market-closed';
    const day = this.market.day;
    this.market.advance(day);
    const order = this.state.active.find(item => item.id === id);
    if (!order) return 'order-unavailable';
    this.close(order, 'cancelled', day);
    return 'ok';
  }

  public advance(day: number): void {
    const state = this.state;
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
    return this.finance.margin.open && !V.replayScene && !V.statFreeze && !V.frozenValues && this.market.day >= this.finance.state.market.day;
  }

  private close(order: LimitOrder, reason: CloseReason, day: number, price: number | null = null): void {
    const { brokerage } = this.finance.state;
    const state = brokerage.orders;
    state.active.splice(state.active.indexOf(order), 1);
    if (reason !== 'filled') brokerage.cash += order.reserve;
    const { reserve: _reserve, ...details } = order;
    state.history.unshift({ ...details, reason, day, price });
    if (state.history.length > historyLimit) state.history.length = historyLimit;
  }
}
