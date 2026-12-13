import Module from './Module';
import Achievements from './Achievements';
import RealEstate, { type RealEstateState } from './Finance/Property/RealEstate';
import Securities, { type Security } from './Finance/Market/Securities';
import MarginTrading, { type MarginState } from './Finance/Market/MarginTrading';
import Newspaper, { type NewspaperState } from './Finance/Market/Newspaper';
import Market from './Finance/Market/Market';
import type { OrderState } from './Finance/Market/Orders';
import Industry, { type IndustryState } from './Finance/Industry/Industry';
import Orphanage, { type OrphanageState } from './Finance/Community/Orphanage';
import Donations, { type DonationsState } from './Finance/Community/Donations';
import Recognition, { type RecognitionState } from './Finance/Community/Recognition';
import Company, { type CompanyState } from './Finance/Company/Company';
import Collection, { type CollectionState } from './Finance/Banking/Collection';
import Bank from './Finance/Banking/Bank';
import Funding, { type BusinessProject } from './Finance/Banking/Funding';
import Online from './Finance/Banking/Online';
import Payment from './Finance/Banking/Payment';
import Insurance, { type InsuranceState } from './Finance/Insurance/Insurance';
import Medical from './Finance/Insurance/Medical';
import bankingTerms from './Finance/Banking/Terms';
import Briefing from './Finance/Briefing';
import Underworld, { type UnderworldState } from './Finance/Underworld';
import Politics, { type PoliticsState } from './Finance/Politics';
import Scandal, { type ScandalState } from './Finance/Scandal';

export type FinanceResult =
  | 'ok'
  | 'already-open'
  | 'already-owned'
  | 'invalid-amount'
  | 'bank-required'
  | 'debit-required'
  | 'atm-limit'
  | 'credit-required'
  | 'brokerage-required'
  | 'insufficient-cash'
  | 'insufficient-bank'
  | 'insufficient-brokerage'
  | 'credit-limit'
  | 'credit-overdue'
  | 'loan-outstanding'
  | 'loan-limit'
  | 'invalid-term'
  | 'no-debt'
  | 'unknown-security'
  | 'insufficient-shares'
  | 'unsettled-shares'
  | 'share-limit'
  | 'market-closed';

export type SharePledge = { symbol: string; shares: number };

type AccountTier = keyof typeof bankingTerms.accountTiers;
type PaymentMethod = 'cash' | 'debit' | 'credit';

export interface BankState {
  // 这里只存必须跨读档延续的事实和账务游标。额度与最低还款额从账户档位和欠款计算。
  opened: boolean;
  opened_day: number;
  account_tier: AccountTier;
  peak_balance: number;
  payment_method: PaymentMethod;
  balance: number;
  reserve_bills: boolean;
  bailey_knows_account: boolean;
  debit_card: boolean;
  atm_withdrawn: number;
  atm_week: number;
  credit_card: boolean;
  credit_debt: number;
  credit_due_day: number;
  credit_missed_payments: number;
  bank_interest_last_day: number;
  loan_debt: number;
  loan_payment: number;
  loan_rate: number;
  loan_term: number;
  loan_due_day: number;
  loan_next_payment_day: number;
  loan_interest_last_day: number;
  loan_missed_payments: number;
  loan_project: BusinessProject | null;
  loan_pledge: SharePledge | null;
  factory_funding: Partial<Record<number, { amount: number; spent: number }>>;
}

interface BrokerageState {
  opened: boolean;
  cash: number;
  holdings: Record<string, number>;
  unsettled: { available_day: number; shares: Record<string, number> } | null;
  costs: Record<string, number>;
  realised: number;
  dividends: number;
  dividend_day: number;
  orders: OrderState;
  margin: MarginState;
}

interface MarketState {
  // 前一交易日价格用于页面涨跌显示。剧情事件的待处理涨跌要跨周末保存。
  seed: number;
  day: number;
  prices: Record<string, number>;
  previous_prices: Record<string, number>;
  shares: Record<string, { total: number; listed: number }>;
  history: { day: number; prices: Record<string, number> }[];
  farm_stage?: number;
  farm_attack_damage?: number;
  pending_farm_moves?: Record<string, number>;
  cafe_stage?: number;
  avery_fate?: string;
  robin_shop?: boolean;
  robin_upgrades?: number;
  robin_staff?: number;
  robin_orders?: number;
  company_events: string[] | null;
  linked_events?: string[];
  news?: { day: number; symbol: string; event: string; move: number; share_change?: number | null; applied_day?: number | null }[];
}

export interface FinanceState {
  account_receipt?: { bank: Partial<BankState>; brokerage: Partial<BrokerageState>; cash?: number; market_seed?: number };
  real_estate: RealEstateState;
  adrian: {
    service_location: string;
    last_offence: '' | 'pressure' | 'insult' | 'queue';
    last_visit: number;
    visits: number;
    last_chat: number;
    account_discussed: boolean;
    home_discussed: boolean;
    career: number;
    career_ready_day: number;
    business_day: number;
    business_days: number;
  };
  bank: BankState;
  brokerage: BrokerageState;
  market: MarketState;
  newspaper: NewspaperState;
  industry: IndustryState;
  orphanage: OrphanageState;
  donations: DonationsState;
  company: CompanyState;
  recognition: RecognitionState;
  underworld: UnderworldState;
  politics: PoliticsState;
  scandal: ScandalState;
  collection: CollectionState;
  insurance: InsuranceState;
  medical_onset: number | null;
  last_result: string | null;
}

const PENCE_PER_POUND = 100;
class Finance extends Module {
  public readonly terms = bankingTerms;
  public readonly bank = new Bank(this);
  public readonly market = new Market(this);
  public readonly margin = new MarginTrading(this);
  public readonly newspaper = new Newspaper(this);
  public readonly industry = new Industry(this);
  public readonly orphanage = new Orphanage(this);
  public readonly donations = new Donations(this);
  public readonly recognition = new Recognition(this);
  public readonly company = new Company(this);
  public readonly underworld = new Underworld(this);
  public readonly politics = new Politics(this);
  public readonly scandal = new Scandal(this);
  public readonly collection = new Collection(this);
  public readonly funding = new Funding(this);
  public readonly online = new Online(this);
  public readonly insurance = new Insurance(this);
  public readonly medical = new Medical(this);
  public readonly briefing = new Briefing(this);
  public readonly realEstate: RealEstate;

  public constructor(core: typeof maplebirch) {
    super(core, 'Finance');
    this.realEstate = new RealEstate(core, this);
  }

  public get open(): boolean {
    return !Time.isWeekEnd() && Time.betweenHours(9, 16);
  }

  public get eventAvailable(): boolean {
    return this.company.canAct && !V.frozenValues && !V.eventforced && !V.nextPassage && !V.nextPassageCheck;
  }

  public get state(): FinanceState {
    return this.accounts();
  }

  /** 价格感受只看现金与可用存款，不把授信额度或未售出的资产当成花得出去的钱。 */
  public get spendingMoney(): number {
    const bank = this.state.bank;
    return Finance.cashOnHand + (bank.opened && bank.debit_card ? this.spendable(bank) : 0);
  }

  public get availableBank(): number {
    return this.spendable(this.state.bank);
  }

  public get billsDue(): number {
    return this.upcoming(this.state.bank, Finance.day);
  }

  private upcoming(bank: BankState, day: number): number {
    const cutoff = day + 7;
    return this.realEstate.mortgage.billsThrough(cutoff) + this.bank.loan.bills(bank, cutoff) + this.bank.credit.bills(bank, cutoff);
  }

  private spendable(bank: BankState, day = Finance.day): number {
    return bank.reserve_bills ? Math.max(0, bank.balance - this.upcoming(bank, day)) : bank.balance;
  }

  public override preInit(): void {
    super.preInit();
    Achievements(this.core, 'Finance');
    this.recognition.preInit();
    this.realEstate.preInit();
    this.core.dynamic.regTimeEvent('onDay', ':deadwood-reblooms-property-management', {
      action: () => this.advance(),
      exact: true,
      priority: 1
    });
    // 时间跳转不触发 onDay，仍由原有逐日游标先入账、后偿债。
    this.core.dynamic.regTimeEvent('onTimeTravel', ':deadwood-reblooms-property-management-travel', {
      cond: data => data.direction === 'forward',
      action: () => this.advance(),
      priority: 1
    });
    this.core.dynamic.regTimeEvent('onHour', ':deadwood-reblooms-household-wages', {
      action: ({ exactPoints }) => {
        // 框架先派发 onDay。跨午夜时保留欠薪重试，房产无需再巡检一次。
        if (!exactPoints?.day) this.advance();
        this.realEstate.staff.advance(Finance.day);
      },
      exact: true,
      priority: 1
    });
    this.company.avery.preInit();
    this.company.suite.preInit();
    this.company.ascension.preInit();
    this.collection.preInit();
    // 其他入口直接跳到收养剧情时，也要在庄园初始化前保留书面决定。
    this.core.dynamic.regStateEvent('gate', 'deadwood-reblooms-orphanage-avery-adoption-block', {
      extra: { passage: ['Mansion Intro Orphanage', 'Mansion Intro'] },
      forceExit: true,
      cond: () => this.orphanage.blocksAdoption,
      output: 'deadwood-reblooms-finance-orphanage-adoption-refused-gate'
    });
    this.market.preInit();
    this.core.on(':passageend', () => this.online.restore());
    this.moneyMacro();
    // 逐日结算后再刷新当天的账户和行情。
    this.core.dynamic.regTimeEvent('onDay', ':deadwood-reblooms-finance-market', {
      action: () => this.updateDay(),
      exact: true
    });
    this.core.dynamic.regTimeEvent('onTimeTravel', ':deadwood-reblooms-finance-market-travel', {
      cond: data => data.direction === 'forward',
      action: () => this.updateDay()
    });
  }

  private updateDay(): void {
    if (!V.Finance || V.replayScene || V.statFreeze || Finance.day < V.Finance.market.day) return;
    Bank.tier(this.state.bank);
    Bank.resetAtm(this.state.bank);
    this.market.advance(Finance.day);
  }

  public advance(): void {
    const state = V.Finance?.real_estate;
    if (!state || V.replayScene || V.statFreeze) return;
    const today = Finance.day;
    if (today < state.last_managed_day) return;
    this.underworld.settle();
    this.realEstate.residents.prune();
    if (today > state.last_managed_day) {
      state.daily_evening = [];
      state.daily_night_wake = false;
    }
    if (state.last_managed_day < 0) {
      // 没有房产也要推进个人债务。具体到期日仍由各账户自己的 V 游标决定。
      state.last_managed_day = today - 1;
    }
    // 逐日补账，让当天到账的租金与公司货款可以支付同一天的工资和债务。
    for (let day = state.last_managed_day + 1; day <= today; day++) {
      this.underworld.cool();
      this.politics.advance(day);
      this.realEstate.settle(day);
      this.core.get('Countryside')?.orchard.advance(day);
      this.company.advance(day);
      this.industry.advance(day);
      this.realEstate.mortgage.advanceThrough(day);
      this.market.advance(day);
      this.bank.settle(day);
      this.collection.mature(day);
      this.company.suite.advance(day);
      this.realEstate.staff.advance(day);
      this.core.get('Transport')?.maintenance.settle(day);
      // 晋升只检查当天真实结算后的账户，不用跳日终点的余额补算过去。
      if (this.state.adrian.career > 0 && this.state.adrian.career < 5) this.core.SugarCube.Wikifier.wikifyEval(`<<deadwood-reblooms-adrian-business-day ${day}>>`);
    }
    state.last_managed_day = today;
    this.company.suite.sync();
  }

  /** 扣除所有个人金融债务后的银行净存款，用于人物业务资格。 */
  public get netDeposit(): number {
    const bank = this.state.bank;
    return Math.max(0, bank.balance - bank.credit_debt - bank.loan_debt - (V.Finance.real_estate?.mortgage?.outstanding ?? 0) - this.state.collection.amount - (this.collection.advance?.amount ?? 0));
  }

  // 房产金额已经以便士储存，此入口不再做英镑换算。
  public payFromBankPennies(amount: unknown, useReserve = false, day = Finance.day): FinanceResult {
    const bank = this.state.bank;
    if (!bank.opened) return 'bank-required';
    if (!bank.debit_card) return 'debit-required';
    const value = Number(amount);
    if (!Number.isSafeInteger(value) || value <= 0) return 'invalid-amount';
    if ((useReserve ? bank.balance : this.spendable(bank, day)) < value) return 'insufficient-bank';
    bank.balance -= value;
    return 'ok';
  }

  public creditBankPennies(amount: unknown): void {
    const value = Number(amount);
    if (Number.isSafeInteger(value) && value > 0) this.state.bank.balance += value;
  }

  public payCashOrDebit(amount: number, source: string): boolean {
    if (!Number.isSafeInteger(amount) || amount < 0) return false;
    if (!amount) return true;
    const cash = Math.min(amount, Finance.cashOnHand);
    if (cash < amount && this.payFromBankPennies(amount - cash) !== 'ok') return false;
    V.money -= cash;
    this.core.SugarCube.Wikifier.wikifyEval(`<<money ${-amount} ${JSON.stringify(source)} \`{recordOnly: true}\`>>`);
    return true;
  }

  public collectBankPennies(amount: unknown, reserveDay?: number): number {
    // 周期费用允许部分收取，调用方负责记录剩余欠款或房况损失。
    const value = Number(amount);
    if (!Number.isSafeInteger(value) || value <= 0) return 0;
    const bank = this.state.bank;
    const paid = Math.clamp(reserveDay === undefined ? bank.balance : this.spendable(bank, reserveDay), 0, value);
    bank.balance -= paid;
    return paid;
  }

  // 授权后优先用银行付租，不足部分由现金补上。原版 rentpay 继续负责扣款和统计。
  public prepareBaileyRent(amount: unknown): void {
    const total = Math.floor(Number(amount));
    const bank = this.state.bank;
    if (!bank.bailey_knows_account || !Number.isSafeInteger(total) || total <= 0) return;
    const cash = Finance.cashOnHand;
    if (cash + bank.balance < total) return;
    const withdrawn = Math.min(bank.balance, total);
    bank.balance -= withdrawn;
    V.money = cash + withdrawn;
  }

  // 证券账户与交易
  public openBrokerageAccount(): FinanceResult {
    const { bank, brokerage } = this.state;
    if (!bank.opened) return 'bank-required';
    if (brokerage.opened) return 'already-open';
    brokerage.opened = true;
    brokerage.dividend_day = Finance.day;
    return 'ok';
  }

  public transferToBrokerage(amount: unknown): FinanceResult {
    const finance = this.state;
    const { bank, brokerage } = finance;
    if (!bank.opened) return 'bank-required';
    if (!brokerage.opened) return 'brokerage-required';
    const value = Finance.toPennies(amount);
    if (value == null) return 'invalid-amount';
    if (value > this.spendable(bank)) return 'insufficient-bank';
    return Finance.moveFunds(finance, amount, 'bank', 'brokerage');
  }

  public transferFromBrokerage(amount: unknown): FinanceResult {
    const finance = this.state;
    const { bank, brokerage } = finance;
    if (!bank.opened) return 'bank-required';
    if (!brokerage.opened) return 'brokerage-required';
    const result = Finance.moveFunds(finance, amount, 'brokerage', 'bank');
    if (result === 'ok') Bank.tier(bank);
    return result;
  }

  public canPay(amount: unknown, source?: unknown): boolean {
    const value = Payment.price(Math.floor(Number(amount)), source);
    return Number.isSafeInteger(value) && value >= 0 && this.paymentBalance(source) >= value;
  }

  public paymentBalance(source?: unknown): number {
    if (source != null && !Finance.isMerchantSource(source)) return Finance.cashOnHand;
    const { cash, debit, credit } = this.paymentLimits(this.state);
    return Math.max(cash, debit, credit);
  }

  public setPaymentMethod(method: unknown): FinanceResult {
    const bank = this.state.bank;
    if (method === 'debit' && !bank.debit_card) return 'debit-required';
    if (method === 'credit' && !bank.credit_card) return 'credit-required';
    if (method !== 'cash' && method !== 'debit' && method !== 'credit') return 'invalid-amount';
    bank.payment_method = method;
    return 'ok';
  }

  private paymentLimits({ bank, collection }: FinanceState): Record<PaymentMethod, number> {
    return {
      cash: Finance.cashOnHand,
      debit: bank.debit_card ? this.spendable(bank) : 0,
      credit: bank.credit_card && bank.credit_missed_payments === 0 && collection.amount === 0 ? Math.max(0, this.bank.limits.credit - bank.credit_debt) : 0
    };
  }

  private charge(amount: unknown, source: unknown): number {
    const value = Payment.price(Math.floor(Number(amount)), source);
    if (!Number.isSafeInteger(value) || value <= 0 || !Finance.isMerchantSource(source)) return 0;
    const state = this.state;
    const { bank } = state;
    const limits = this.paymentLimits(state);
    const methods: PaymentMethod[] = [bank.payment_method, 'cash', 'debit', 'credit'];
    const method = methods.find(method => limits[method] >= value);
    if (!method) return 0;
    bank.payment_method = method;
    if (method === 'debit') bank.balance -= value;
    else if (method === 'credit') this.bank.credit.charge(bank, value);
    else return 0;
    return value;
  }

  // 包装原版 money 宏：银行卡负责扣款，原宏以 recordOnly 保留消费统计。
  private moneyMacro(): void {
    const charge = (amount: unknown, source: unknown) => this.charge(amount, source);
    const refresh = () => this.refresh();
    const paid = (source: unknown) => this.realEstate.outings.shopping.paid(typeof source === 'string' || source instanceof String ? String(source) : '');
    this.core.tool.wrap('money', function (next) {
      const [amountArg, sourceArg, optional] = this.args;
      if (!(typeof sourceArg === 'string' || sourceArg instanceof String || sourceArg === undefined) || !(optional === undefined || (typeof optional === 'object' && optional !== null))) return next();
      const amount = Number(amountArg);
      const recordOnly = typeof optional === 'object' && optional !== null && 'recordOnly' in optional && optional.recordOnly;
      const cashOnly = typeof optional === 'object' && optional !== null && 'cashOnly' in optional && optional.cashOnly;
      const charged = !recordOnly && !cashOnly && amount < 0 ? charge(-amount, sourceArg) : 0;
      if (!charged) {
        const cash = V.money;
        const result = next();
        if (!recordOnly && amount < 0 && V.money < cash) paid(sourceArg);
        return result;
      }
      const argumentCount = this.args.length;
      const originalAmount = this.args[0];
      this.args[0] = -charged;
      this.args[2] = { ...(typeof optional === 'object' && optional !== null ? optional : {}), recordOnly: true };
      let result;
      try {
        result = next();
      } finally {
        this.args[0] = originalAmount;
        if (argumentCount > 2) this.args[2] = optional;
        this.args.length = argumentCount;
      }
      paid(sourceArg);
      refresh();
      return result;
    });
  }

  public refresh(source: 'counter' | 'phone' | 'load' = 'counter'): void {
    this.online.sync(source);
    this.core.SugarCube.Wikifier.wikifyEval('<<updatesidebarmoney>>');
    if (document.getElementById('deadwood-reblooms-finance-caption'))
      this.core.SugarCube.Wikifier.wikifyEval('<<replace "#deadwood-reblooms-finance-caption">><<deadwood-reblooms-finance-caption-content>><</replace>>');
  }

  public accounts(securities: readonly Security[] = this.market.catalog): FinanceState {
    // 账户和行情始终读取当前 V，不把可变状态放进 setup 或模块实例。
    const finance = V.Finance as FinanceState;
    if (finance.market.day < 0) finance.market.day = Finance.day;
    if (!Number.isSafeInteger(finance.market.seed) || finance.market.seed === 0) finance.market.seed = Securities.generate();
    for (const item of securities) {
      finance.brokerage.holdings[item.symbol] ??= 0;
      finance.brokerage.costs[item.symbol] ??= 0;
      finance.market.shares[item.symbol] ??= { total: item.totalShares, listed: item.listedShares };
      const initialPrice =
        item.symbol === 'ALF' && finance.market.farm_stage === undefined
          ? Math.round(item.initialPrice * (Number(V.farm_stage) >= 12 ? 1.188 : Number(V.farm_stage) >= 9 ? 1.08 : 1))
          : item.initialPrice;
      finance.market.prices[item.symbol] ??= initialPrice;
      finance.market.previous_prices[item.symbol] ??= finance.market.prices[item.symbol];
    }
    finance.market.farm_stage ??= Math.max(0, Math.floor(Number(V.farm_stage) || 0));
    finance.market.farm_attack_damage ??= Boolean(V.farm_attacked) && Array.isArray(V.fields_damaged) ? V.fields_damaged.length : 0;
    finance.market.pending_farm_moves ??= {};
    finance.market.cafe_stage ??= Math.max(0, Math.floor(Number(V.chef_state) || 0));
    finance.market.avery_fate ??= String(V.avery_fate ?? '');
    // 历史账务未结清时不按最终日期升档，正常交易仍即时记录净存款峰值。
    if (!V.replayScene && !V.statFreeze && Finance.day >= finance.market.day) {
      if (finance.real_estate.last_managed_day >= Finance.day) Bank.tier(finance.bank);
      Bank.resetAtm(finance.bank);
    }
    return finance;
  }

  // 金额换算与转账
  public static get cashOnHand(): number {
    const cash = Math.floor(Number(V.money));
    return Number.isFinite(cash) ? Math.max(0, cash) : 0;
  }

  public static toPennies(value: unknown): number | null {
    const amount = Math.round(Number(value) * PENCE_PER_POUND);
    return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
  }

  public static get day(): number {
    return Math.max(0, Math.floor(Number(Time.days) || 0));
  }

  /** 与柜台标出的日历日期一致，在午夜换日。 */
  public static get calendarDay(): number {
    return Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay) - Math.floor(Time.startDate.timeStamp / TimeConstants.secondsPerDay);
  }

  private static isMerchantSource(source: unknown): boolean {
    if (bankingTerms.merchants.locations.includes(String(V.location))) return true;
    if (!(typeof source === 'string' || source instanceof String)) return false;
    const name = String(source);
    return bankingTerms.merchants.sources.includes(name) || name.startsWith('hospital') || name.startsWith('pharmacy');
  }

  public static moveFunds(finance: FinanceState, amount: unknown, source: 'cash' | 'bank' | 'brokerage', target: 'cash' | 'bank' | 'brokerage'): FinanceResult {
    const value = Finance.toPennies(amount);
    if (value == null) return 'invalid-amount';
    const balances = {
      cash: Finance.cashOnHand,
      bank: finance.bank.balance,
      brokerage: finance.brokerage.cash
    };
    if (balances[source] < value) {
      if (source === 'cash') return 'insufficient-cash';
      if (source === 'bank') return 'insufficient-bank';
      return 'insufficient-brokerage';
    }
    if (!Number.isSafeInteger(balances[target] + value)) return 'invalid-amount';
    if (source === 'cash') V.money = balances.cash - value;
    else if (source === 'bank') finance.bank.balance -= value;
    else finance.brokerage.cash -= value;
    if (target === 'cash') V.money = Finance.cashOnHand + value;
    else if (target === 'bank') finance.bank.balance += value;
    else finance.brokerage.cash += value;
    return 'ok';
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Finance: Finance;
  }
}

export default Finance;
