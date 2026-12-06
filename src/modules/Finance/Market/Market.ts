import securitiesSource from '@/assets/finance/market/securities.yaml';
import terms from '../../../assets/finance/market/trading.json';
import CompanyEvents from './CompanyEvents';
import Portfolio from './Portfolio';
import Orders, { type LimitOrder } from './Orders';
import Securities, { type Security } from './Securities';
import Finance, { type FinanceResult, type FinanceState } from '../../Finance';

type SellResult = FinanceResult | 'reserved-shares';

export default class Market {
  public readonly orders: Orders;

  public constructor(private readonly finance: Finance) {
    this.orders = new Orders(finance, this, (order, day) => this.fill(order, day));
  }

  private get state(): FinanceState {
    return this.finance.state;
  }

  private get robin() {
    return this.finance.core.get('Romance') ? V.Romance?.robin : undefined;
  }

  public get catalog(): readonly Security[] {
    // setup 只缓存静态目录。扩展企业按当前模块解锁，已挂牌证券保留报价与平仓入口。
    const finance = ((setup.DeadwoodReblooms ??= {}).finance ??= {});
    const securities = (finance.securities ??= this.loadCatalog());
    const prices = V.Finance?.market?.prices;
    const available = securities.filter(({ symbol }) => {
      if ((prices?.[symbol] ?? 0) > 0) return true;
      if (symbol === 'ALF') return Number(V.farm_stage) >= 7;
      if (symbol === 'RDS') return this.robin?.shop === true;
      if (symbol === 'CSN') return !!this.finance.core.get('LifeSimulation')?.casino;
      if (symbol === 'HSG') return !!this.finance.core.get('Transport');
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
    return new Portfolio(this.finance.accounts(catalog), catalog, day);
  }

  public pledgeLimit(symbol: string, shares: number, portfolio = this.portfolio()): number {
    if (!Number.isSafeInteger(shares) || shares <= 0 || ['ALF', 'RDS'].includes(symbol) || portfolio.check(symbol, shares) !== 'ok') return 0;
    const value = portfolio.state.market.prices[symbol] * shares;
    return Number.isSafeInteger(value) ? Math.max(0, Math.floor((value - this.fee(value, true)) / 2)) : 0;
  }

  public realisePledge(debt: number, day: number): number {
    const { bank, market, brokerage } = this.state;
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
    return Securities.settled(this.state, symbol, day);
  }

  public get supply(): ReturnType<typeof Securities.supply> {
    const catalog = this.catalog;
    return Securities.supply(this.finance.accounts(catalog), catalog);
  }

  public preInit(): void {
    const { core } = this.finance;
    core.tool.onInit(() => void this.catalog);
    core.dynamic.regTimeEvent('onHour', ':deadwood-reblooms-market-open', {
      exact: true,
      cond: () => !!V.Finance?.brokerage?.orders?.active.length,
      action: () => this.advance(Finance.day)
    });
    core.on(':variable', () => {
      const catalog = this.catalog;
      CompanyEvents.capture(this.finance.accounts(catalog).market, catalog);
    });
    core.on(':passagestart', passage => {
      if (passage.title.startsWith('Deadwood Reblooms Financial Centre')) this.advance(Finance.day);
    });
    core.on(':passageend', (passage, content) => {
      if (
        V.replayScene ||
        V.statFreeze ||
        !/^(?:Cliff Street$|Ocean Breeze$|Chef |Photo|Farm |Deadwood Reblooms (?:House Floor$|Street (?:Cargo|Bount|Heist)|Transport Taxi|Robin|Orchard|Orphanage|Financial Centre|Factory|Company))/.test(
          passage.title
        )
      )
        return;
      this.advance(Finance.day, content);
    });
  }

  public finishBefore(day: number, quotedDay = this.state.market.day): void {
    // 跳时可能越过上一次报价日的开市时刻，先用当日旧报价结算。
    if (day > quotedDay) this.orders.advance(quotedDay);
  }

  public advance(day: number, content?: ParentNode): void {
    if (V.replayScene || V.statFreeze || !Number.isInteger(day) || day > Finance.day) return;
    const catalog = this.catalog;
    const state = this.finance.accounts(catalog);
    if (day < state.market.day) return;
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
      const robin = this.robin;
      Securities.applyEvents(
        state.market,
        catalog,
        robin?.shop,
        robin?.shop ? { upgrades: robin.lemonade + robin.chocolate, staff: robin.shop_staff, orders: this.finance.core.get('Countryside')?.orchard.state.orders_completed ?? 0 } : undefined,
        content
      );
    }
    this.finance.margin.advance(day);
    const latest = state.market.history.at(-1);
    if (latest?.day === day) latest.prices = { ...state.market.prices };
  }

  public buy(symbol: unknown, amount: unknown): FinanceResult {
    if (symbol === 'ALF' || symbol === 'RDS') return 'share-limit';
    this.advance(Finance.day);
    const { brokerage, market } = this.state;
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
    this.state.market.seed = Securities.generate();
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
    const price = this.state.market.prices[symbol];
    if (!price || available <= 0) return 0;
    const cash = this.state.brokerage.cash;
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
    const { brokerage } = this.state;
    const value = price * shares;
    const cost = value + this.fee(value);
    const cash = brokerage.cash + (reserve ?? 0) - cost;
    if (![cost, cash, (brokerage.costs[symbol] ?? 0) + cost].every(Number.isSafeInteger)) return 'invalid-amount';
    if (cost > (reserve ?? brokerage.cash)) return 'insufficient-brokerage';
    brokerage.cash = cash;
    Securities.acquire(this.state, symbol, shares, cost, day);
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
    const price = this.state.market.prices[order.symbol];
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
            : Math.floor(Securities.settled(state, item.symbol, recordDay) * market.prices[item.symbol] * item.weeklyDividendRate * (item.symbol === 'AVY' ? averyRate : 1))),
        0
      );
      brokerage.cash += payment;
      brokerage.dividends += payment;
      // 融券卖出的股票仍属于出借人，分红日需补偿对方，不将卖出款当作可用资金。
      for (const position of brokerage.margin.positions) {
        if (position.kind !== 'stock' || position.side !== -1 || position.opened >= recordDay) continue;
        if (position.symbol === 'ALF' || position.symbol === 'RDS') continue;
        const item = catalog.find(item => item.symbol === position.symbol);
        position.fees += Math.floor(position.units * market.prices[position.symbol] * (item?.weeklyDividendRate ?? 0) * (position.symbol === 'AVY' ? averyRate : 1));
      }
      brokerage.dividend_day = recordDay;
    }
  }

  private loadCatalog(): Security[] {
    const data = this.finance.core.yaml.load(securitiesSource);
    if (!Array.isArray(data)) throw new Error('Finance securities config must be an array.');
    return data.map((item, index) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error(`Finance security #${index + 1} is invalid.`);
      const security = item as Partial<Security>;
      if (!security.symbol || typeof security.name !== 'string' || !security.name.trim() || !Number.isFinite(security.initialPrice) || !Number.isFinite(security.volatility)) {
        throw new Error(`Finance security #${index + 1} is incomplete.`);
      }
      if (
        !Number.isSafeInteger(security.totalShares) ||
        security.totalShares! <= 0 ||
        !Number.isSafeInteger(security.listedShares) ||
        security.listedShares! <= 0 ||
        security.listedShares! > security.totalShares!
      ) {
        throw new Error(`Finance security #${index + 1} has an invalid share supply.`);
      }
      return {
        symbol: String(security.symbol),
        name: security.name,
        initialPrice: Math.max(1, Math.floor(security.initialPrice!)),
        totalShares: security.totalShares!,
        listedShares: security.listedShares!,
        volatility: Math.clamp(Math.floor(security.volatility!), 1, 20),
        weeklyDividendRate: Math.clamp(Number(security.weeklyDividendRate) || 0, 0, 0.01)
      };
    });
  }

  private static shares(value: unknown): number | null {
    const amount = Number(value);
    return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
  }
}
