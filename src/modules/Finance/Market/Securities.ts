import Random from '../../DeadwoodReblooms/Random';
import type { FinanceState } from '../../Finance';
import terms from '../../../assets/finance/market/rules.json';
import CompanyEvents from './CompanyEvents';

export interface Security {
  symbol: string;
  name: string;
  initialPrice: number;
  totalShares: number;
  listedShares: number;
  volatility: number;
  weeklyDividendRate: number;
  issuer?: true;
}

type MarketState = FinanceState['market'];

/** 证券行情与剧情涨跌，不持有存档，始终操作调用方提供的状态。 */
export default class Securities {
  public static settled(finance: FinanceState, symbol: string, day: number): number {
    const { holdings, unsettled } = finance.brokerage;
    const pending = unsettled && day < unsettled.available_day ? (unsettled.shares[symbol] ?? 0) : 0;
    return Math.max(0, (holdings[symbol] ?? 0) - pending);
  }

  public static acquire(finance: FinanceState, symbol: string, shares: number, cost: number, day: number): void {
    const { brokerage } = finance;
    brokerage.holdings[symbol] = (brokerage.holdings[symbol] ?? 0) + shares;
    brokerage.costs[symbol] = (brokerage.costs[symbol] ?? 0) + cost;
    if (!brokerage.unsettled || day >= brokerage.unsettled.available_day) brokerage.unsettled = { available_day: Securities.nextTradingDay(day), shares: {} };
    brokerage.unsettled.shares[symbol] = (brokerage.unsettled.shares[symbol] ?? 0) + shares;
  }

  public static supply(finance: FinanceState, securities: readonly Security[]): Record<string, { total: number; listed: number; held: number; available: number }> {
    const { holdings, margin } = finance.brokerage;
    const supply = Object.fromEntries(
      securities.map(({ symbol }) => {
        const shares = finance.market.shares[symbol];
        const held = holdings[symbol] ?? 0;
        return [symbol, { ...shares, held, available: ['ALF', 'RDS'].includes(symbol) ? 0 : Math.max(0, shares.listed - held) }];
      })
    );
    for (const position of margin.positions) {
      if (position.kind !== 'stock' || !Object.hasOwn(supply, position.symbol)) continue;
      const stock = supply[position.symbol];
      if (position.side === 1) stock.held += position.units;
      stock.available = Math.max(0, stock.available - position.units);
    }
    return supply;
  }

  public static tradingDay(day: number): boolean {
    // Time.days 从开局时刻起算，星期必须固定在开局日期，不能随午夜的当前星期偏移。
    const weekDay = ((((Number(Time.startDate.weekDay) - 1 + day) % 7) + 7) % 7) + 1;
    return weekDay >= 2 && weekDay <= 6;
  }

  public static nextTradingDay(day: number): number {
    do day++;
    while (!Securities.tradingDay(day));
    return day;
  }

  // 每日行情
  public static generate(): number {
    return Math.floor(Random.current.unit() * 0x100000000) >>> 0 || 1;
  }

  public static dailyMove(item: Security, day: number, seed: number): number {
    const value = CompanyEvents.hash(item.symbol, day, seed);
    const roll = value / 0x100000000;
    if (roll < terms.extreme_chance / 2 || roll >= 1 - terms.extreme_chance / 2) {
      const magnitude = terms.extreme_min_percent + (value % (terms.extreme_max_percent - terms.extreme_min_percent + 1));
      return roll < 0.5 ? -magnitude : magnitude;
    }
    if (roll < (terms.extreme_chance + terms.shock_chance) / 2 || roll >= 1 - (terms.extreme_chance + terms.shock_chance) / 2) {
      const magnitude = terms.shock_min_percent + (value % (terms.shock_max_percent - terms.shock_min_percent + 1));
      return roll < 0.5 ? -magnitude : magnitude;
    }
    const limit = item.volatility * terms.volatility_basis_points;
    return ((value % (limit * 2 + 1)) - limit + item.volatility * terms.growth_basis_points) / 100;
  }

  public static nextPrice(item: Security, price: number, day: number, seed: number): number {
    const next = Math.round((price * (100 + Securities.dailyMove(item, day, seed))) / 100);
    return Math.clamp(next, 1, Number.MAX_SAFE_INTEGER);
  }

  private static advanceShares(finance: FinanceState, securities: readonly Security[], day: number): void {
    const market = finance.market;
    const supply = Securities.supply(finance, securities);
    for (const item of securities) {
      // 私人合伙的旧挂牌记录只保留退出，不再生成增发、回购或流通调整。
      if (item.symbol === 'ALF' || item.symbol === 'RDS' || item.issuer) continue;
      if (CompanyEvents.hash(`capital:${item.symbol}`, day, market.seed) / 0x100000000 >= terms.capital_chance) continue;
      const event = (['share_issue', 'share_buyback', 'share_release', 'share_lockup'] as const)[CompanyEvents.hash(`capital-event:${item.symbol}`, day, market.seed) % 4];
      const held = Securities.settled(finance, 'AVY', day);
      if (item.symbol === 'AVY' && held > finance.market.shares.AVY.total / 2 && (event === 'share_issue' || event === 'share_buyback')) continue;
      const shares = market.shares[item.symbol];
      const percent = terms.capital_min_percent + (CompanyEvents.hash(`capital-size:${item.symbol}`, day, market.seed) % (terms.capital_max_percent - terms.capital_min_percent + 1));
      const amount = Math.max(1, Math.floor((shares.listed * percent) / 100));
      let change: number;
      if (event === 'share_issue') {
        change = Math.min(amount, Number.MAX_SAFE_INTEGER - shares.total);
        shares.total += change;
        shares.listed += change;
      } else if (event === 'share_buyback') {
        change = -Math.min(amount, supply[item.symbol].available, shares.total - 1);
        shares.total += change;
        shares.listed += change;
      } else if (event === 'share_release') {
        change = Math.max(0, Math.min(amount, shares.total - shares.listed));
        shares.listed += change;
      } else {
        change = -Math.min(amount, supply[item.symbol].available);
        shares.listed += change;
      }
      if (!change) continue;
      const move = terms.capital_moves[event];
      market.prices[item.symbol] = Math.clamp(Math.round((market.prices[item.symbol] * (100 + move)) / 100), 1, Number.MAX_SAFE_INTEGER);
      CompanyEvents.record(market, item.symbol, event, move, day, change);
    }
  }

  public static applyMoves(market: MarketState, securities: readonly Security[], day = Math.floor(Time.days)): void {
    for (const item of securities) {
      const move = market.pending_farm_moves?.[item.symbol] ?? 0;
      if (!move) continue;
      market.prices[item.symbol] = Math.clamp(Math.round((market.prices[item.symbol] * (100 + move)) / 100), 1, Number.MAX_SAFE_INTEGER);
    }
    for (const notice of market.news ?? []) {
      if (notice.applied_day === null && securities.some(item => item.symbol === notice.symbol)) notice.applied_day = day;
    }
    market.pending_farm_moves = {};
  }

  public static applyEvents(market: MarketState, securities: readonly Security[], shop?: boolean, business?: { upgrades: number; staff: number; orders: number }, content?: ParentNode): void {
    const record = (symbol: string, event: string, move: number) => {
      CompanyEvents.record(market, symbol, event, move).applied_day = null;
    };
    const stage = Math.max(0, Math.floor(Number(V.farm_stage) || 0));
    const previousStage = market.farm_stage ?? stage;
    const moves = (market.pending_farm_moves ??= {});
    for (const [level, symbol, move] of [
      [7, 'RMY', -2],
      [9, 'ALF', 8],
      [9, 'RMY', -3],
      [12, 'ALF', 10],
      [12, 'RMY', -4]
    ] as const) {
      if (previousStage < level && stage >= level) {
        moves[symbol] = (moves[symbol] ?? 0) + move;
        record(symbol, 'farm', move);
      }
    }
    market.farm_stage = stage;

    const damage = Boolean(V.farm_attacked) && Array.isArray(V.fields_damaged) ? V.fields_damaged.length : 0;
    const newDamage = Math.max(0, damage - (market.farm_attack_damage ?? 0));
    if (newDamage > 0) {
      moves.ALF = (moves.ALF ?? 0) - Math.min(12, newDamage * 2);
      moves.RMY = (moves.RMY ?? 0) + Math.min(3, newDamage);
      record('ALF', 'raid', -Math.min(12, newDamage * 2));
    }
    market.farm_attack_damage = damage;

    // 进入第七阶段时仍营业一周，实际施工停业另按 chef_rework 判断。
    const cafeStage = Math.max(0, Math.floor(Number(V.chef_state) || 0));
    const previousCafeStage = market.cafe_stage ?? cafeStage;
    for (const [level, move] of [
      [2, 3],
      [7, -4],
      [9, 10]
    ] as const) {
      if (previousCafeStage < level && cafeStage >= level) {
        moves.OBC = (moves.OBC ?? 0) + move;
        record('OBC', 'cafe', move);
      }
    }
    market.cafe_stage = cafeStage;

    // 原版高楼事件的结局：仪式成功获得麋鹿们支持，救援路线则仍有火灾损失。
    const averyFate = String(V.avery_fate ?? '');
    if (market.avery_fate !== averyFate) {
      const move = averyFate === 'ascended' ? 8 : averyFate === 'saved' ? -4 : ['fallen', 'kicked'].includes(averyFate) ? -12 : 0;
      if (move) {
        moves.AVY = (moves.AVY ?? 0) + move;
        record('AVY', 'avery', move);
      }
      market.avery_fate = averyFate;
    }
    // 店铺挂牌与实际经营节点分别去重。日常订单只在有限里程碑影响报价，不能刷订单无限抬价。
    if (shop !== undefined) {
      if (market.robin_shop !== undefined && market.robin_shop !== shop) {
        if (securities.some(item => item.symbol === 'RDS')) moves.RDS = (moves.RDS ?? 0) + (shop ? 5 : -15);
        record('RDS', 'shop', shop ? 5 : -15);
      }
      market.robin_shop = shop;
    }
    if (business) {
      const upgrades = Math.clamp(Math.floor(business.upgrades), 0, 4);
      const staff = Math.clamp(Math.floor(business.staff), 0, 2);
      const orders = Math.max(0, Math.floor(business.orders));
      const upgraded = upgrades - (market.robin_upgrades ?? upgrades);
      const hired = staff - (market.robin_staff ?? staff);
      const supplied = [1, 5, 10].filter(count => count > (market.robin_orders ?? orders) && count <= orders).length;
      for (const [event, move] of [
        ['shop_upgrade', upgraded * 2],
        ['shop_staff', hired * 2],
        ['shop_supply', supplied * 2]
      ] as const) {
        if (!move) continue;
        moves.RDS = (moves.RDS ?? 0) + move;
        record('RDS', event, move);
      }
      market.robin_upgrades = upgrades;
      market.robin_staff = staff;
      market.robin_orders = orders;
    }
    CompanyEvents.capture(market, securities, content);
    if (Number(Time.weekDay) !== 1 && Number(Time.weekDay) !== 7 && Securities.tradingDay(Math.floor(Time.days))) Securities.applyMoves(market, securities);
  }

  public static updatePrices(finance: FinanceState, securities: readonly Security[], onDay?: (day: number) => void, targetDay = Math.floor(Time.days)): void {
    const currentDay = Math.clamp(Math.floor(targetDay), 0, Math.floor(Time.days));
    if (finance.market.day < 0) {
      // 新存档首次跨日时，也要计算刚过去的营业日行情。
      finance.market.day = currentDay - 1;
    }
    if (currentDay <= finance.market.day) return;
    for (let day = finance.market.day + 1; day <= currentDay; day++) {
      if (!Securities.tradingDay(day)) {
        onDay?.(day);
        continue;
      }
      finance.market.previous_prices = { ...finance.market.prices };
      for (const item of securities) finance.market.prices[item.symbol] = Securities.nextPrice(item, finance.market.prices[item.symbol], day, finance.market.seed);
      Securities.applyMoves(finance.market, securities, day);
      CompanyEvents.daily(finance.market, securities, day);
      Securities.advanceShares(finance, securities, day);
      finance.market.history.push({ day, prices: { ...finance.market.prices } });
      if (finance.market.history.length > 30) finance.market.history.shift();
      onDay?.(day);
    }
    finance.market.day = currentDay;
  }
}
