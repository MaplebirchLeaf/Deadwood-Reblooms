import Bank from '../Banking/Bank';
import securitiesSource from '@/assets/Finance/market/securities.yaml';
import { trading as terms } from '@/module/Finance/Rules';
import CompanyEvents from './CompanyEvents';
import Portfolio from './Portfolio';
import Orders, { type LimitOrder } from './Orders';
import Securities, { type Security } from './Securities';
import Finance, { type FinanceResult, type FinanceState } from '../../Finance';

type SellResult = FinanceResult | 'reserved-shares';

export default class Market {
  public readonly orders: Orders;

  public constructor(private readonly finance: Finance) {
    this.securities = maplebirch.yaml.load(securitiesSource) as Security[];
    this.orders = new Orders(finance, this, (order, day) => this.fill(order, day));
  }

  private readonly securities: Security[];
  public get catalog(): readonly Security[] {
    const securities = this.securities;
    const prices = V.Finance?.market?.prices;
    const available = securities.filter(({ symbol }) => {
      if ((prices?.[symbol] ?? 0) > 0) return true;
      if (symbol === 'ALF') return V.alexFarm?.stage >= 7;
      if (symbol === 'RDS' || symbol === 'HSG') return false;
      return true;
    });
    const own = V.Finance?.company?.board && this.finance.company.board.security;
    return own ? [...available, own] : available;
  }

  public label(security: Security | string): string {
    const item = typeof security === 'string' ? this.catalog.find(entry => entry.symbol === security) : security;
    return item?.issuer ? item.name : this.finance.core.t(item?.name ?? `deadwood-reblooms:finance:security:${security}`);
  }

  public portfolio(day = Finance.day): Portfolio {
    const catalog = this.catalog;
    return new Portfolio(V.Finance, catalog, day);
  }

  public pledgeLimit(symbol: string, shares: number, portfolio = this.portfolio()): number {
    if (!Number.isSafeInteger(shares) || shares <= 0 || ['ALF', 'RDS'].includes(symbol) || portfolio.check(symbol, shares) !== 'ok') return 0;
    const value = portfolio.state.market.prices[symbol] * shares;
    return Number.isSafeInteger(value) ? Math.max(0, Math.floor((value - this.fee(value, true)) / 2)) : 0;
  }

  public realisePledge(debt: number, day: number): number {
    const { bank, market, brokerage } = V.Finance;
    const pledge = bank.loan_pledge;
    if (!pledge) return 0;
    const price =
      market.history
        .slice()
        .reverse()
        .find(quote => quote.day <= day)?.prices[pledge.symbol] ?? market.prices[pledge.symbol];
    if (!(price > 0)) return 0;
    const gross = Math.max(debt + terms.minimum_fee, Math.ceil(debt / (1 - terms.fee_rate)));
    const shares = Math.min(pledge.shares, Math.ceil(gross / price));
    const cash = brokerage.cash;
    if (this.sellAt(pledge.symbol, shares, price, this.portfolio(day), shares, true) !== 'ok') return 0;
    const paid = Math.min(debt, brokerage.cash - cash);
    brokerage.cash -= paid;
    return paid;
  }

  public settled(symbol: string, day = Finance.day): number {
    return Securities.settled(V.Finance, symbol, day);
  }

  public get supply(): ReturnType<typeof Securities.supply> {
    const catalog = this.catalog;
    return Securities.supply(V.Finance, catalog);
  }

  public load(): void {
    const catalog = this.catalog;
    this.initialize(catalog);
    CompanyEvents.capture(V.Finance.market, catalog);
  }

  public preInit(): void {
    const { core } = this.finance;
    // 房产日结的优先级为 1，先清账，再按当天余额刷新账户和行情。
    const refresh = () => this.advance(Finance.day);
    core.dynamic.Time.add('onDay', ':deadwood-reblooms-finance-market', { exact: true, action: refresh });
    core.dynamic.Time.add('onTimeTravel', ':deadwood-reblooms-finance-market-travel', { cond: data => data.direction === 'forward', action: refresh });
    core.dynamic.Time.add('onHour', ':deadwood-reblooms-market-open', {
      exact: true,
      cond: () => !!V.Finance?.brokerage?.orders?.active.length,
      action: refresh
    });
    core.on(':passagestart', passage => {
      if (passage.title.startsWith('Deadwood Reblooms Financial Centre')) refresh();
    });
    core.on(':passageend', (passage, content) => {
      if (
        V.replayScene ||
        V.statFreeze ||
        !/^(?:Cliff Street$|Ocean Breeze$|Chef |Photo|Farm |Deadwood Reblooms (?:House Floor$|Robin|Orchard|Orphanage|Financial Centre|Factory|Company))/.test(passage.title)
      )
        return;
      this.advance(Finance.day, content);
    });
  }

  public finishBefore(day: number, quotedDay = V.Finance.market.day): void {
    // 跳时可能越过上一次报价日的开市时刻，先用当日旧报价结算。
    if (day > quotedDay) this.orders.advance(quotedDay);
  }

  public advance(day: number, content?: ParentNode): void {
    if (V.replayScene || V.statFreeze || !Number.isInteger(day) || day > Finance.day) return;
    const state = V.Finance;
    if (!state || day < state.market.day) return;
    const catalog = this.catalog;
    this.initialize(catalog);
    this.finishBefore(day, state.market.day);
    Securities.updatePrices(
      state,
      catalog,
      day => {
        this.payDividends(state, catalog, day);
        this.finance.margin.advance(day);
        this.orders.advance(day);
      },
      day
    );
    this.orders.advance(day);
    if (day === Finance.day) {
      Securities.applyEvents(state.market, catalog, undefined, undefined, content);
    }
    this.finance.margin.advance(day);
    const latest = state.market.history.at(-1);
    if (latest?.day === day) latest.prices = { ...state.market.prices };
  }

  public buy(symbol: unknown, amount: unknown): FinanceResult {
    if (symbol === 'ALF' || symbol === 'RDS') return 'share-limit';
    this.advance(Finance.day);
    const { brokerage, market } = V.Finance;
    if (!brokerage.opened) return 'brokerage-required';
    if (!this.finance.open) return 'market-closed';
    const item = this.catalog.find(security => security.symbol === symbol);
    if (!item) return 'unknown-security';
    const shares = Market.shares(amount);
    if (shares == null) return 'invalid-amount';
    // 成交后重置未来行情，避免回退后按已知涨跌交易。
    const result = this.buyAt(item.symbol, shares, market.prices[item.symbol], Finance.day);
    if (result === 'ok') this.resetSeed();
    return result;
  }

  public sell(symbol: unknown, amount?: unknown): SellResult {
    this.advance(Finance.day);
    const portfolio = this.portfolio();
    const { brokerage, market } = portfolio.state;
    if (!brokerage.opened) return 'brokerage-required';
    if (!this.finance.open) return 'market-closed';
    const item = portfolio.catalog.find(security => security.symbol === symbol);
    if (!item) return 'unknown-security';
    const shares = arguments.length === 1 ? portfolio.position(item.symbol).sellable : Market.shares(amount);
    if (shares === 0) return portfolio.check(item.symbol, 1);
    if (shares == null) return 'invalid-amount';
    const result = this.sellAt(item.symbol, shares, market.prices[item.symbol], portfolio);
    if (result === 'ok') this.resetSeed();
    return result;
  }

  public resetSeed(): void {
    V.Finance.market.seed = Securities.generate();
  }

  public fee(value: number, standard = false): number {
    // 限价买单在较低价位成交时，费用也必须随成交额下降。
    const block = terms.executive_block;
    const discount = !standard && this.finance.company.executive ? Math.max(0, value - block.threshold) * block.discount : 0;
    return Math.max(terms.minimum_fee, Math.ceil((value - discount) * terms.fee_rate));
  }

  public maxBuy(symbol: string): number {
    if (symbol === 'ALF' || symbol === 'RDS') return 0;
    const available = this.supply[symbol]?.available ?? 0;
    const price = V.Finance.market.prices[symbol];
    if (!price || available <= 0) return 0;
    const cash = V.Finance.brokerage.cash;
    let lower = 0;
    let upper = Math.clamp(Math.floor((cash - terms.minimum_fee) / price), 0, available);
    while (lower < upper) {
      const shares = lower + Math.ceil((upper - lower) / 2);
      const value = price * shares;
      if (value + this.fee(value) <= cash) lower = shares;
      else upper = shares - 1;
    }
    return lower;
  }

  private buyAt(symbol: string, shares: number, price: number, day: number, reserve?: number): FinanceResult {
    if (shares > (this.supply[symbol]?.available ?? 0)) return 'share-limit';
    const { brokerage } = V.Finance;
    const value = price * shares;
    const cost = value + this.fee(value);
    const cash = brokerage.cash + (reserve ?? 0) - cost;
    if (![cost, cash, (brokerage.costs[symbol] ?? 0) + cost].every(Number.isSafeInteger)) return 'invalid-amount';
    if (cost > (reserve ?? brokerage.cash)) return 'insufficient-brokerage';
    brokerage.cash = cash;
    Securities.acquire(V.Finance, symbol, shares, cost, day);
    return 'ok';
  }

  private sellAt(symbol: string, shares: number, price: number, portfolio: Portfolio, release = 0, liquidation = false): SellResult {
    const result = portfolio.check(symbol, shares, release);
    if (result !== 'ok') return result;
    const { brokerage } = portfolio.state;
    const value = price * shares;
    const net = value - this.fee(value, liquidation);
    const cost = Math.round((brokerage.costs[symbol] ?? 0) * (shares / brokerage.holdings[symbol]));
    if (net < 0 || ![value, brokerage.cash + net, brokerage.realised + net - cost].every(Number.isSafeInteger)) return 'invalid-amount';
    brokerage.holdings[symbol] -= shares;
    brokerage.costs[symbol] = Math.max(0, (brokerage.costs[symbol] ?? 0) - cost);
    brokerage.realised += net - cost;
    brokerage.cash += net;
    return 'ok';
  }

  private fill(order: LimitOrder, day: number): number | null {
    const price = V.Finance.market.prices[order.symbol];
    if (order.side === 'buy') {
      if (price > order.limit || this.buyAt(order.symbol, order.shares, price, day, order.reserve) !== 'ok') return null;
    } else if (price < order.limit || this.sellAt(order.symbol, order.shares, price, this.portfolio(day), order.shares) !== 'ok') return null;
    return price;
  }

  private payDividends(state: FinanceState, catalog: readonly Security[], day: number): void {
    const { brokerage, market } = state;
    if (!brokerage.opened || brokerage.dividend_day < 0) return;
    while (brokerage.dividend_day + 7 <= day) {
      const recordDay = brokerage.dividend_day + 7;
      const averyRate = this.finance.company.shareholders.dividend(recordDay);
      const payment = catalog.reduce(
        (total, item) =>
          total +
          (['ALF', 'RDS'].includes(item.symbol)
            ? 0
            : Math.floor(Securities.settled(state, item.symbol, recordDay) * market.prices[item.symbol] * item.weekly_dividend_rate * (item.symbol === 'AVY' ? averyRate : 1))),
        0
      );
      brokerage.cash += payment;
      brokerage.dividends += payment;
      // 融券卖出的股票仍属于出借人，分红日需补偿对方，不将卖出款当作可用资金。
      for (const position of brokerage.margin.positions) {
        if (position.kind !== 'stock' || position.side !== -1 || position.opened >= recordDay) continue;
        if (position.symbol === 'ALF' || position.symbol === 'RDS') continue;
        const item = catalog.find(item => item.symbol === position.symbol);
        position.fees += Math.floor(position.units * market.prices[position.symbol] * (item?.weekly_dividend_rate ?? 0) * (position.symbol === 'AVY' ? averyRate : 1));
      }
      brokerage.dividend_day = recordDay;
      if (payment > 0) this.finance.notify?.({ day: recordDay, topic: 'dividend', data: { amount: payment } });
    }
  }

  public open(): FinanceResult {
    const { bank, brokerage } = V.Finance;
    if (!bank.opened) return 'bank-required';
    if (brokerage.opened) return 'already-open';
    brokerage.opened = true;
    brokerage.dividend_day = Finance.day;
    return 'ok';
  }

  public transfer(target: 'bank' | 'brokerage', amount: unknown): FinanceResult {
    const { bank, brokerage } = V.Finance;
    if (!bank.opened) return 'bank-required';
    if (!brokerage.opened) return 'brokerage-required';
    if (target === 'brokerage') {
      const value = Finance.toPennies(amount);
      if (value == null) return 'invalid-amount';
      if (value > this.finance.availableBank) return 'insufficient-bank';
      return Finance.moveFunds(V.Finance, amount, 'bank', target);
    }
    const result = Finance.moveFunds(V.Finance, amount, 'brokerage', target);
    if (result === 'ok') Bank.tier(bank);
    return result;
  }

  private initialize(securities: readonly Security[]): void {
    // 账户和行情始终读取当前 V，不把可变状态放进 setup 或模块实例。
    const finance = V.Finance;
    const { stage = 0, assault } = V.alexFarm ?? {};
    if (finance.market.day < 0) finance.market.day = Finance.day;
    if (!Number.isSafeInteger(finance.market.seed) || finance.market.seed === 0) finance.market.seed = Securities.generate();
    for (const item of securities) {
      finance.brokerage.holdings[item.symbol] ??= 0;
      finance.brokerage.costs[item.symbol] ??= 0;
      finance.market.shares[item.symbol] ??= { total: item.total_shares, listed: item.listed_shares };
      const initial_price = item.symbol === 'ALF' && finance.market.farm_stage === undefined ? Math.round(item.initial_price * (stage >= 12 ? 1.188 : stage >= 9 ? 1.08 : 1)) : item.initial_price;
      finance.market.prices[item.symbol] ??= initial_price;
      finance.market.previous_prices[item.symbol] ??= finance.market.prices[item.symbol];
    }
    finance.market.farm_stage ??= stage;
    finance.market.farm_attack_damage ??= assault?.happenedWhilePcAway ? assault.burntFields.length : 0;
    finance.market.pending_farm_moves ??= {};
    finance.market.cafe_stage ??= Math.max(0, Math.floor(Number(V.chef_state) || 0));
    finance.market.avery_fate ??= String(V.avery_fate ?? '');
    // 历史账务未结清时不按最终日期升档，正常交易仍即时记录净存款峰值。
    if (!V.replayScene && !V.statFreeze && Finance.day >= finance.market.day) {
      if (finance.real_estate.last_managed_day >= Finance.day) Bank.tier(finance.bank);
      Bank.resetAtm(finance.bank);
    }
  }

  private static shares(value: unknown): number | null {
    const amount = Number(value);
    return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
  }
}
