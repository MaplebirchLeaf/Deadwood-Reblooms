import securitiesSource from '@/assets/finance/securities.yaml';
import terms from '../../../assets/finance/trading.json';
import CompanyEvents from './CompanyEvents';
import Securities, { type Security } from './Securities';
import type Finance from '../../Finance';
import type { FinanceResult, FinanceState } from '../../Finance';

export default class Market {
  public constructor(private readonly finance: Finance) {}

  private get state(): FinanceState {
    return this.finance.state;
  }

  private get day(): number {
    return Math.max(0, Math.floor(Number(Time.days) || 0));
  }

  public get catalog(): readonly Security[] {
    // setup 只缓存静态目录。扩展企业按当前模块解锁，已挂牌证券保留报价与平仓入口。
    const finance = ((setup.DeadwoodReblooms ??= {}).finance ??= {});
    const securities = (finance.securities ??= this.loadCatalog());
    return securities.filter(item => {
      if (item.symbol === 'ALF') return Number(V.farm_stage) >= 7;
      if (item.symbol === 'RDS') return !!this.finance.core.get('Robin')?.state?.shop || (V.Finance?.market?.prices?.RDS ?? 0) > 0;
      if (item.symbol === 'CSN') return !!this.finance.core.get('LifeSimulation')?.casino || (V.Finance?.market?.prices?.CSN ?? 0) > 0;
      if (item.symbol === 'HSG') return !!this.finance.core.get('Transport') || (V.Finance?.market?.prices?.[item.symbol] ?? 0) > 0;
      return true;
    });
  }

  public get sellable(): Record<string, number> {
    const { holdings, unsettled } = this.state.brokerage;
    const locked = unsettled !== null && this.day < unsettled.available_day;
    return Object.fromEntries(Object.entries(holdings).map(([symbol, shares]) => [symbol, Math.max(0, shares - (locked ? (unsettled.shares[symbol] ?? 0) : 0))]));
  }

  public get supply(): ReturnType<typeof Securities.supply> {
    return Securities.supply(this.state, this.catalog);
  }

  public preInit(): void {
    const { core } = this.finance;
    core.tool.onInit(() => void this.catalog);
    core.on(':variable', () => CompanyEvents.capture(this.state.market, this.catalog));
    core.on(':passagestart', passage => {
      if (passage.title.startsWith('Deadwood Reblooms Financial Centre')) this.advance(this.day);
    });
    core.on(':passageend', (passage, content) => {
      if (
        V.replayScene ||
        V.statFreeze ||
        !/^(?:Cliff Street$|Ocean Breeze$|Chef |Photo|Farm |Deadwood Robin Bailey Reckoning Finish$|Deadwood Street (?:Cargo|Bount|Heist)|Deadwood Transport Taxi|Deadwood Reblooms (?:Robin|Orchard|Orphanage|Financial Centre|Factory|Company))/.test(
          passage.title
        )
      )
        return;
      this.advance(this.day, content);
    });
  }

  public advance(day: number, content?: ParentNode): void {
    if (V.replayScene || V.statFreeze || !Number.isInteger(day) || day > this.day || day < this.state.market.day) return;
    Securities.updatePrices(
      this.state,
      this.catalog,
      day => {
        this.payDividends(day);
        this.finance.margin.advance(day);
      },
      day
    );
    if (day === this.day) {
      const robin = this.finance.core.get('Robin')?.state;
      Securities.applyEvents(
        this.state.market,
        this.catalog,
        robin?.shop,
        robin?.shop ? { upgrades: robin.lemonade + robin.chocolate, staff: robin.shop_staff, orders: this.finance.core.get('Orchard')?.state.orders_completed ?? 0 } : undefined,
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
    if (shares > this.supply[item.symbol].available) return 'share-limit';
    const cost = market.prices[item.symbol] * shares;
    if (!Number.isSafeInteger(cost)) return 'invalid-amount';
    const fee = this.fee(cost);
    if (cost + fee > brokerage.cash) return 'insufficient-brokerage';
    brokerage.cash -= cost + fee;
    brokerage.holdings[item.symbol] += shares;
    brokerage.costs[item.symbol] = (brokerage.costs[item.symbol] ?? 0) + cost + fee;
    const day = this.day;
    if (brokerage.unsettled === null || day >= brokerage.unsettled.available_day) brokerage.unsettled = { available_day: Securities.nextTradingDay(day), shares: {} };
    brokerage.unsettled.shares[item.symbol] = (brokerage.unsettled.shares[item.symbol] ?? 0) + shares;
    // 成交后重置未来行情，避免回退后按已知涨跌交易。
    market.seed = Securities.generate();
    return 'ok';
  }

  public sell(symbol: unknown, amount: unknown): FinanceResult {
    this.advance(this.day);
    const { brokerage, market } = this.state;
    if (!brokerage.opened) return 'brokerage-required';
    if (!this.finance.margin.open) return 'market-closed';
    const item = this.catalog.find(security => security.symbol === symbol);
    if (!item) return 'unknown-security';
    const shares = Market.shares(amount);
    if (shares == null) return 'invalid-amount';
    if (shares > brokerage.holdings[item.symbol]) return 'insufficient-shares';
    if (shares > this.sellable[item.symbol]) return 'unsettled-shares';
    const proceeds = market.prices[item.symbol] * shares;
    if (!Number.isSafeInteger(proceeds)) return 'invalid-amount';
    const cost = Math.round(((brokerage.costs[item.symbol] ?? 0) * shares) / brokerage.holdings[item.symbol]);
    const net = proceeds - this.fee(proceeds);
    if (net < 0) return 'invalid-amount';
    brokerage.holdings[item.symbol] -= shares;
    brokerage.costs[item.symbol] = Math.max(0, (brokerage.costs[item.symbol] ?? 0) - cost);
    brokerage.realised += net - cost;
    brokerage.cash += net;
    market.seed = Securities.generate();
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

  private payDividends(day: number): void {
    const { brokerage, market } = this.state;
    if (!brokerage.opened || brokerage.dividend_day < 0) return;
    while (brokerage.dividend_day + 7 <= day) {
      const averyRate = this.finance.company.shareholders.dividend(brokerage.dividend_day + 7);
      const payment = this.catalog.reduce(
        (total, item) =>
          total +
          (['ALF', 'RDS'].includes(item.symbol) ? 0 : Math.floor(brokerage.holdings[item.symbol] * market.prices[item.symbol] * item.weeklyDividendRate * (item.symbol === 'AVY' ? averyRate : 1))),
        0
      );
      brokerage.cash += payment;
      brokerage.dividends += payment;
      // 融券卖出的股票仍属于出借人，分红日需补偿对方，不将卖出款当作可用资金。
      for (const position of brokerage.margin.positions) {
        if (position.kind !== 'stock' || position.side !== -1 || position.opened >= brokerage.dividend_day + 7) continue;
        if (position.symbol === 'ALF' || position.symbol === 'RDS') continue;
        const item = this.catalog.find(item => item.symbol === position.symbol);
        position.fees += Math.floor(position.units * market.prices[position.symbol] * (item?.weeklyDividendRate ?? 0) * (position.symbol === 'AVY' ? averyRate : 1));
      }
      brokerage.dividend_day += 7;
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
