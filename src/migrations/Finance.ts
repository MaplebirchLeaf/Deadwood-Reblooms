import bankTerms from '../modules/Finance/Banking/Terms';
import projects from '../assets/finance/community/donations.json';

type Data = Record<string, any>;
const DAY = 86400;
const bridgeVersions = new Set(['0.0.0', '2.0.0', '2.0.1', '2.0.2', '2.0.3']);

const adrianFields: Record<string, string> = {
  lastVisit: 'last_visit',
  lastChat: 'last_chat',
  accountDiscussed: 'account_discussed',
  homeDiscussed: 'home_discussed',
  careerReadyDay: 'career_ready_day',
  businessDay: 'business_day',
  businessDays: 'business_days',
  visits: 'visits',
  career: 'career',
  last_offence: 'last_offence'
};

export default class Finance {
  private static record(value: unknown): Data | undefined {
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Data) : undefined;
  }

  private static nonnegativeInteger(value: unknown): value is number {
    return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
  }

  private static finiteValues(data: Data): boolean {
    return Object.values(data).every(value => typeof value !== 'number' || Number.isFinite(value));
  }

  private static validLedger(value: unknown): value is { bank: Data; brokerage: Data; market: Data } {
    const finance = this.record(value);
    const bank = this.record(finance?.bank);
    const brokerage = this.record(finance?.brokerage);
    const market = this.record(finance?.market);
    const holdings = this.record(brokerage?.holdings);
    const prices = this.record(market?.prices);
    const previous = this.record(market?.previous_prices);
    if (!bank || !brokerage || !market || !holdings || !prices || !previous) return false;

    return (
      typeof bank.opened === 'boolean' &&
      typeof brokerage.opened === 'boolean' &&
      Number.isSafeInteger(market.seed) &&
      Number.isSafeInteger(market.day) &&
      [
        bank.balance,
        bank.peak_balance,
        bank.credit_debt,
        bank.loan_debt,
        bank.loan_payment,
        bank.atm_withdrawn,
        brokerage.cash,
        ...Object.values(holdings),
        ...Object.values(prices),
        ...Object.values(previous)
      ].every(this.nonnegativeInteger) &&
      [
        'opened_day',
        'atm_week',
        'credit_due_day',
        'credit_missed_payments',
        'bank_interest_last_day',
        'loan_term',
        'loan_due_day',
        'loan_next_payment_day',
        'loan_interest_last_day',
        'loan_missed_payments'
      ].every(key => Number.isSafeInteger(bank[key])) &&
      typeof bank.loan_rate === 'number' &&
      bank.loan_rate >= 0 &&
      this.finiteValues(bank)
    );
  }

  private static validEstate(value: unknown): value is Data {
    const estate = this.record(value);
    const owned = this.record(estate?.owned);
    const management = this.record(estate?.management);
    const residents = this.record(estate?.residents);
    if (!estate || !owned || !management || !residents) return false;

    const auction = this.record(estate.last_auction);
    const mortgage = this.record(estate.mortgage);
    return (
      Object.values(owned).every(value => typeof value === 'boolean') &&
      Object.values(management).every(room => this.record(room) && [room.condition, room.renovation, room.next_settlement_day].every(this.nonnegativeInteger) && typeof room.rented === 'boolean') &&
      Object.values(residents).every(names => Array.isArray(names) && names.every(name => typeof name === 'string')) &&
      (estate.last_auction === null || (!!auction && [auction.proceeds, auction.debt, auction.surplus].every(this.nonnegativeInteger))) &&
      (estate.mortgage === null ||
        (!!mortgage &&
          [mortgage.outstanding, mortgage.arrears, mortgage.weekly_payment].every(this.nonnegativeInteger) &&
          ['next_payment_day', 'last_interest_day', 'last_day', 'maturity_day'].every(key => Number.isSafeInteger(mortgage[key])) &&
          (mortgage.weekly_rate === undefined || (typeof mortgage.weekly_rate === 'number' && mortgage.weekly_rate >= 0)) &&
          this.finiteValues(mortgage)))
    );
  }

  private static validAdrian(value: unknown): value is Data {
    const adrian = this.record(value);
    return (
      !!adrian &&
      ['lastVisit', 'visits', 'lastChat', 'career', 'careerReadyDay', 'businessDay', 'businessDays'].every(field => Number.isSafeInteger(adrian[field])) &&
      typeof adrian.accountDiscussed === 'boolean' &&
      typeof adrian.homeDiscussed === 'boolean' &&
      ['', 'pressure', 'insult', 'queue'].includes(adrian.last_offence)
    );
  }

  private static ledgerUsed(state: Data | undefined): boolean {
    const bank = this.record(state?.bank);
    const brokerage = this.record(state?.brokerage);
    const margin = this.record(brokerage?.margin);
    const collection = this.record(state?.collection);
    // 自动生成的价格与结算游标无法证明玩家使用过账户。
    return (
      Boolean(bank?.opened || bank?.debit_card || bank?.credit_card || bank?.bailey_knows_account || brokerage?.opened) ||
      (bank?.opened_day ?? -1) >= 0 ||
      (bank?.payment_method ?? 'cash') !== 'cash' ||
      [
        bank?.balance,
        bank?.peak_balance,
        bank?.credit_debt,
        bank?.loan_debt,
        bank?.credit_missed_payments,
        bank?.loan_missed_payments,
        bank?.atm_withdrawn,
        brokerage?.cash,
        brokerage?.realised,
        brokerage?.dividends,
        margin?.closed,
        margin?.realised,
        collection?.amount
      ].some(amount => (amount ?? 0) !== 0) ||
      Object.values(this.record(brokerage?.holdings) ?? {}).some(amount => amount !== 0) ||
      Object.values(this.record(brokerage?.costs) ?? {}).some(amount => amount !== 0) ||
      brokerage?.unsettled != null ||
      margin?.recovery != null ||
      Boolean(margin?.positions?.length || margin?.history?.length) ||
      bank?.loan_pledge != null ||
      Object.keys(this.record(bank?.factory_funding) ?? {}).length > 0
    );
  }

  private static estateUsed(state: Data | undefined): boolean {
    return (
      Object.values(this.record(state?.owned) ?? {}).some(Boolean) ||
      Object.keys(this.record(state?.management) ?? {}).length > 0 ||
      Object.values(this.record(state?.residents) ?? {}).some(names => Array.isArray(names) && names.length > 0) ||
      state?.mortgage != null ||
      state?.last_auction != null ||
      state?.tenant_property != null
    );
  }

  private static adrianUsed(state: Data | undefined): boolean {
    return (
      Boolean(state?.account_discussed || state?.home_discussed || state?.last_offence) ||
      (state?.last_visit ?? -1) >= 0 ||
      (state?.last_chat ?? -1) >= 0 ||
      (state?.business_day ?? -1) >= 0 ||
      [state?.visits, state?.career, state?.business_days, state?.career_ready_day].some(value => (value ?? 0) > 0)
    );
  }

  private static restoreLegacy(variables: Data, current: Data | undefined, day: number | undefined): Data | undefined {
    const legacy = this.record(variables.VanillaPlus);
    const version = current?.version ?? this.record(variables.DeadwoodReblooms)?.version;
    if (!legacy || (version != null && !bridgeVersions.has(version))) return current;

    if (this.validLedger(legacy.finance) && !this.ledgerUsed(current)) {
      const { bank, brokerage, market } = structuredClone(legacy.finance);
      current ??= {};
      const previousBrokerage = this.record(current.brokerage);
      const previousMarket = this.record(current.market);
      current.bank = { ...this.record(current.bank), ...bank };
      current.brokerage = { ...previousBrokerage, ...brokerage, holdings: { ...this.record(previousBrokerage?.holdings), ...brokerage.holdings } };
      current.market = {
        ...previousMarket,
        ...market,
        prices: { ...this.record(previousMarket?.prices), ...market.prices },
        previous_prices: { ...this.record(previousMarket?.previous_prices), ...market.previous_prices },
        history: market.history ?? []
      };
      // 老账没有历史分红游标。仅记录导入当日，不生成任何补发。
      if (brokerage.opened && brokerage.dividend_day === undefined && day !== undefined) current.brokerage.dividend_day = day;
    }

    if (this.validEstate(legacy.real_estate) && !this.estateUsed(this.record(current?.real_estate))) {
      const estate = structuredClone(legacy.real_estate);
      for (const management of Object.values(estate.management) as Data[]) {
        management.upgrades ??= [];
        management.rest_day ??= -1;
        management.affection_days ??= {};
        management.vacancy_until ??= 0;
        management.rental_issue ??= null;
      }
      if (estate.mortgage) {
        estate.mortgage.purpose ??= 'purchase';
        estate.mortgage.weekly_rate ??= 0.0035;
      }
      if (estate.last_auction) estate.last_auction.shortfall ??= 0;
      current ??= {};
      current.real_estate = { ...this.record(current.real_estate), ...estate };
    }

    if (this.validAdrian(legacy.adrian) && !this.adrianUsed(this.record(current?.adrian))) {
      const adrian = legacy.adrian;
      current ??= {};
      current.adrian = { ...this.record(current.adrian), ...Object.fromEntries(Object.entries(adrianFields).map(([from, to]) => [to, adrian[from]])) };
    }
    return current;
  }

  /** 只处理已确认是旧档的单个历史节点，所有时间均来自节点本身。 */
  public static upgrade(variables: Data): void {
    const day = this.nonnegativeInteger(variables.timeStamp) ? Math.floor(variables.timeStamp / DAY) : undefined;
    const saved = this.record(variables.Finance);
    const state = this.restoreLegacy(variables, saved, day);
    if (!state) return;
    if (state !== saved) variables.Finance = state;

    const bank = this.record(state.bank);
    if (bank && day !== undefined) {
      if (bank.opened === true && (bank.bank_interest_last_day ?? -1) < 0) bank.bank_interest_last_day = day;
      if (bank.opened === true && (bank.opened_day ?? -1) < 0) bank.opened_day = day;
      if (bank.credit_debt > 0 && (bank.credit_due_day ?? 0) <= 0) bank.credit_due_day = day + bankTerms.creditBillingDays;
    }

    const donations = this.record(state.donations);
    if (!donations || day === undefined || !Number.isSafeInteger(variables.startDate)) return;
    const now = variables.startDate + variables.timeStamp;
    if (!Number.isSafeInteger(now)) return;
    const totals = this.record(donations.total);
    // 已募足且无采购时间的项目在原流程中可以验收，仍保留签署、换货及奖励记录。
    for (const { id, goal } of projects) {
      const total = totals?.[id];
      if (!this.nonnegativeInteger(total) || total < goal) continue;
      if (id !== 'school' && donations.aid === undefined) donations.aid = {};
      const slots = id === 'school' ? donations : this.record(donations.aid);
      if (!slots) continue;
      if (slots[id] === undefined) slots[id] = {};
      const order = this.record(slots[id]);
      if (order && order.ordered_at == null && order.replacement_at == null) order.ordered_at = now - 3 * DAY;
    }
  }
}
