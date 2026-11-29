import securitiesSource from '@/assets/finance/market/securities.yaml';
import terms from '../../../assets/finance/market/trading.json';
import CompanyEvents from './CompanyEvents';
import Orders, { type LimitOrder } from './Orders';
import Securities, { type Security } from './Securities';
import type Finance from '../../Finance';
import type { FinanceResult, FinanceState } from '../../Finance';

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

  public get day(): number {
    return Math.max(0, Math.floor(Number(Time.days) || 0));
  }

  public get catalog(): readonly Security[] {
    // setup 只缓存静态目录。扩展企业按当前模块解锁，已挂牌证券保留报价与平仓入口。
    const finance = ((setup.DeadwoodReblooms ??= {}).finance ??= {});
    const securities = (finance.securities ??= this.loadCatalog());
    return securities.filter(item => {
      if (item.symbol === 'ALF') return Number(V.farm_stage) >= 7;
      if (item.symbol === 'RDS') return this.robin?.shop === true || (V.Finance?.market?.prices?.RDS ?? 0) > 0;
      if (item.symbol === 'CSN') return !!this.finance.core.get('LifeSimulation')?.casino || (V.Finance?.market?.prices?.CSN ?? 0) > 0;
      if (item.symbol === 'HSG') return !!this.finance.core.get('Transport') || (V.Finance?.market?.prices?.[item.symbol] ?? 0) > 0;
      return true;
    });
  }

  public get sellable(): Record<string, number> {
    return Object.fromEntries(Object.keys(this.state.brokerage.holdings).map(symbol => [symbol, Math.max(0, this.settled(symbol) - this.reserved(symbol))]));
  }

  private reserved(symbol: string): number {
    const pledge = this.state.bank.loan_pledge;
    return this.orders.reserved(symbol) + (pledge?.symbol === symbol ? pledge.shares : 0);
  }

  public pledgeLimit(symbol: string, shares: number): number {
    if (!Number.isSafeInteger(shares) || shares <= 0 || ['ALF', 'RDS'].includes(symbol) || this.canSell(symbol, shares) !== 'ok') return 0;
    const value = this.state.market.prices[symbol] * shares;
    return Number.isSafeInteger(value) ? Math.max(0, Math.floor((value - this.fee(value)) / 2)) : 0;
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
    const gross = Math.max(debt + terms.minimumFee, Math.ceil(debt / (1 - terms.feeRate)));
    const shares = Math.min(pledge.shares, Math.ceil(gross / price));
    const cash = brokerage.cash;
    if (this.sellAt(pledge.symbol, shares, price, day, shares) !== 'ok') return 0;
    const paid = Math.min(debt, brokerage.cash - cash);
    brokerage.cash -= paid;
    return paid;
  }

  public settled(symbol: string, day = this.day): number {
    return Securities.settled(this.state, symbol, day);
  }

  public get supply(): ReturnType<typeof Securities.supply> {
    return Securities.supply(this.state, this.catalog);
  }

  public preInit(): void {
    const { core } = this.finance;
    core.tool.onInit(() => void this.catalog);
    core.dynamic.regTimeEvent('onHour', ':deadwood-reblooms-market-open', {
      exact: true,
      cond: () => !!V.Finance?.brokerage?.orders?.active.length,
      action: () => this.advance(this.day)
    });
    core.on(':variable', () => CompanyEvents.capture(this.state.market, this.catalog));
    core.on(':passagestart', passage => {
      if (passage.title.startsWith('Deadwood Reblooms Financial Centre')) this.advance(this.day);
    });
    core.on(':passageend', (passage, content) => {
      if (
        V.replayScene ||
        V.statFreeze ||
        !/^(?:Cliff Street$|Ocean Breeze$|Chef |Photo|Farm |Deadwood Reblooms Robin Bailey Reckoning Finish$|Deadwood Reblooms Street (?:Cargo|Bount|Heist)|Deadwood Reblooms Transport Taxi|Deadwood Reblooms (?:Robin|Orchard|Orphanage|Financial Centre|Factory|Company))/.test(
          passage.title
        )
      )
        return;
      this.advance(this.day, content);
    });
  }

  public finishBefore(day: number): void {
    // 跳时可能越过上一次报价日的开市时刻，先用当日旧报价结算。
    const quotedDay = this.state.market.day;
    if (day > quotedDay) this.orders.advance(quotedDay);
  }

  public advance(day: number, content?: ParentNode): void {
    if (V.replayScene || V.statFreeze || !Number.isInteger(day) || day > this.day || day < this.state.market.day) return;
    this.finishBefore(day);
    Securities.updatePrices(
      this.state,
      this.catalog,
      day => {
        this.payDividends(day);
        this.finance.margin.advance(day);
        this.orders.advance(day);
      },
      day
    );
    this.orders.advance(day);
    if (day === this.day) {
      const robin = this.robin;
      Securities.applyEvents(
        this.state.market,
        this.catalog,
        robin?.shop,
        robin?.shop ? { upgrades: robin.lemonade + robin.chocolate, staff: robin.shop_staff, orders: this.finance.core.get('Countryside')?.orchard.state.orders_completed ?? 0 } : undefined,
        content
      );
    }
    this.finance.margin.advance(day);
    const latest = this.state.market.history.at(-1);
    if (latest?.day === day) latest.prices = { ...this.state.market.prices };
  }

  public buy(symbol: unknown, amount: unknown): FinanceResult {
    if (symbol === 'ALF' || symbol === 'RDS') return 'share-limit';
    this.advance(this.day);
    const { brokerage, market } = this.state;
    if (!brokerage.opened) return 'brokerage-required';
    if (!this.finance.margin.open) return 'market-closed';
    const item = this.catalog.find(security => security.symbol === symbol);
    if (!item) return 'unknown-security';
    const shares = Market.shares(amount);
    if (shares == null) return 'invalid-amount';
    // 成交后重置未来行情，避免回退后按已知涨跌交易。
    const result = this.buyAt(item.symbol, shares, market.prices[item.symbol], this.day);
    if (result === 'ok') this.resetSeed();
    return result;
  }

  public sell(symbol: unknown, amount: unknown): SellResult {
    this.advance(this.day);
    const { brokerage, market } = this.state;
    if (!brokerage.opened) return 'brokerage-required';
    if (!this.finance.margin.open) return 'market-closed';
    const item = this.catalog.find(security => security.symbol === symbol);
    if (!item) return 'unknown-security';
    const shares = Market.shares(amount);
    if (shares == null) return 'invalid-amount';
    const result = this.sellAt(item.symbol, shares, market.prices[item.symbol], this.day);
    if (result === 'ok') this.resetSeed();
    return result;
  }

  public canSell(symbol: string, shares: number, day = this.day, release = 0): SellResult {
    if (shares > (this.state.brokerage.holdings[symbol] ?? 0)) return 'insufficient-shares';
    const settled = this.settled(symbol, day);
    if (shares > settled) return 'unsettled-shares';
    if (shares > settled - this.reserved(symbol) + release) return 'reserved-shares';
    return 'ok';
  }

  public resetSeed(): void {
    this.state.market.seed = Securities.generate();
  }

  public fee(value: number): number {
    return Math.max(terms.minimumFee, Math.ceil(value * terms.feeRate));
  }

  public maxBuy(symbol: string): number {
    if (symbol === 'ALF' || symbol === 'RDS') return 0;
    const available = this.supply[symbol]?.available ?? 0;
    const price = this.state.market.prices[symbol];
    if (!price || available <= 0) return 0;
    const cash = this.state.brokerage.cash;
    let shares = Math.clamp(Math.floor((cash - terms.minimumFee) / price), 0, available);
    shares = Math.min(shares, Math.floor(cash / (price * (1 + terms.feeRate))));
    while (shares > 0 && price * shares + this.fee(price * shares) > cash) shares--;
    return shares;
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

  private sellAt(symbol: string, shares: number, price: number, day: number, release = 0): SellResult {
    const result = this.canSell(symbol, shares, day, release);
    if (result !== 'ok') return result;
    const { brokerage } = this.state;
    const value = price * shares;
    const net = value - this.fee(value);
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
    } else if (price < order.limit || this.sellAt(order.symbol, order.shares, price, day, order.shares) !== 'ok') return null;
    return price;
  }

  private payDividends(day: number): void {
    const { brokerage, market } = this.state;
    if (!brokerage.opened || brokerage.dividend_day < 0) return;
    while (brokerage.dividend_day + 7 <= day) {
      const recordDay = brokerage.dividend_day + 7;
      const averyRate = this.finance.company.shareholders.dividend(recordDay);
      const payment = this.catalog.reduce(
        (total, item) =>
          total +
          (['ALF', 'RDS'].includes(item.symbol)
            ? 0
            : Math.floor(this.settled(item.symbol, recordDay) * market.prices[item.symbol] * item.weeklyDividendRate * (item.symbol === 'AVY' ? averyRate : 1))),
        0
      );
      brokerage.cash += payment;
      brokerage.dividends += payment;
      // 融券卖出的股票仍属于出借人，分红日需补偿对方，不将卖出款当作可用资金。
      for (const position of brokerage.margin.positions) {
        if (position.kind !== 'stock' || position.side !== -1 || position.opened >= recordDay) continue;
        if (position.symbol === 'ALF' || position.symbol === 'RDS') continue;
        const item = this.catalog.find(item => item.symbol === position.symbol);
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
