import Rent from './DeadwoodReblooms/Rent';
import type { Module } from '@scml-dol-maplebirch/types';
import Debug from './DeadwoodReblooms/Debug';
import FinanceDebug from './Finance/Debug';
import Achievements from './Finance/Achievements';
import convertFinance, { moveCasino } from '@/migrations/Finance';
import defaults from './Finance/Defaults';
import Casino, { type CasinoState } from './Finance/Casino';
import RealEstate, { type RealEstateState } from './Finance/Property/RealEstate';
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
import Receipt from './Finance/Banking/Receipt';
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

type AccountTier = keyof typeof bankingTerms.account_tiers;
export type PaymentMethod = 'cash' | 'debit' | 'credit';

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
  loan_pledge: SharePledge | null;
  factory_funding: { site: number; amount: number; spent: number } | null;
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
  casino: CasinoState;
  account_receipt?:
    | { bank: BankState; brokerage: BrokerageState; cash: number; market_seed: number }
    | { bank: Pick<BankState, 'balance' | 'peak_balance' | 'account_tier'>; brokerage: Pick<BrokerageState, 'cash'> };
  real_estate: RealEstateState;
  adrian: {
    service_location: string;
    last_offence: '' | 'pressure' | 'insult' | 'queue';
    last_visit: number;
    visits: number;
    last_chat: number;
    last_date: number;
    till: '' | 'reported' | 'covered' | 'returned';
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

export type Notice = { day: number } & (
  | { topic: 'order'; data: { id: number; side: 'buy' | 'sell'; symbol: string; shares: number; price: number | null } }
  | { topic: 'dividend'; data: { amount: number; company?: true } }
  | { topic: 'credit' | 'loan'; data: { scheduled: number; paid: number; remaining?: number } }
  | { topic: 'policy'; data: { id: string; expires: number } }
);

const PENCE_PER_POUND = 100;
export default class Finance implements Module {
  public notify?: (notice: Notice) => void;
  public readonly debug = new FinanceDebug(this);
  public readonly casino: Casino;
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
  public readonly payment = new Payment(this);
  private readonly receipt = new Receipt(this);
  public readonly insurance = new Insurance(this);
  public readonly medical = new Medical(this);
  public readonly briefing = new Briefing(this);
  public readonly realEstate: RealEstate;

  public constructor(public readonly core: typeof maplebirch) {
    this.casino = new Casino(core);
    this.realEstate = new RealEstate(core, this);
  }

  public get testing(): boolean {
    return Debug.testing('Finance');
  }

  public get open(): boolean {
    return this.testing || (!Time.isWeekEnd() && Time.betweenHours(9, 16));
  }

  public get eventAvailable(): boolean {
    return this.testing || (this.company.canAct && !V.frozenValues && !V.eventforced && !V.nextPassage && !V.nextPassageCheck);
  }

  /** 价格感受只看现金与可用存款，不把授信额度或未售出的资产当成花得出去的钱。 */
  public get spendingMoney(): number {
    const bank = V.Finance.bank;
    return Finance.cashOnHand + (bank.opened && bank.debit_card ? this.spendable(bank) : 0);
  }

  public get availableBank(): number {
    return this.spendable(V.Finance.bank);
  }

  public get billsDue(): number {
    return this.upcoming(V.Finance.bank, Finance.day);
  }

  private upcoming(bank: BankState, day: number): number {
    const cutoff = day + 7;
    return this.realEstate.mortgage.billsThrough(cutoff) + this.bank.loan.bills(bank, cutoff) + this.bank.credit.bills(bank, cutoff);
  }

  private spendable(bank: BankState, day = Finance.day): number {
    return bank.reserve_bills ? Math.max(0, bank.balance - this.upcoming(bank, day)) : bank.balance;
  }

  public preInit(): void {
    this.core.on(':variable', source => {
      if (source === 'backComp') moveCasino();
      this.core.utils.fill(V, { Finance: defaults });
      if (source === 'backComp') convertFinance(V.Finance);
      this.market.load();
    });
    this.core.dynamic.Time.add('onDay', 'deadwood-reblooms-casino-daily', {
      exact: true,
      action: () => {
        V.Finance.casino.daily = {};
      }
    });
    Achievements(this.core);
    this.realEstate.preInit();
    this.core.dynamic.Time.add('onDay', ':deadwood-reblooms-property-management', {
      action: () => this.advance(),
      exact: true,
      priority: 1
    });
    // 时间跳转不触发 onDay，仍由原有逐日游标先入账、后偿债。
    this.core.dynamic.Time.add('onTimeTravel', ':deadwood-reblooms-property-management-travel', {
      cond: data => data.direction === 'forward',
      action: () => this.advance(),
      priority: 1
    });
    this.core.dynamic.Time.add('onHour', ':deadwood-reblooms-household-wages', {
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
    this.core.dynamic.State.add('gate', 'deadwood-reblooms-orphanage-avery-adoption-block', {
      extra: { passage: ['Mansion Intro Orphanage', 'Mansion Intro'] },
      forceExit: true,
      cond: () => this.orphanage.blocksAdoption,
      output: 'deadwood-reblooms-finance-orphanage-adoption-refused-gate'
    });
    this.market.preInit();
    this.core.on(':passageend', () => this.receipt.restore());
    this.payment.preInit();
  }

  public advance(through = Finance.day): void {
    const state = V.Finance?.real_estate;
    if (!state || V.replayScene || V.statFreeze) return;
    const today = Math.min(through, Finance.day);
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
    const orchard = this.core.get('Countryside')?.orchard;
    const first = orchard?.firstShift ?? 0;
    for (let day = state.last_managed_day + 1; day <= today; day++) {
      // 先结清此前的班次，今天的分红只够支付今天起的开销。
      if (orchard && orchard.state.day < first + day) orchard.advance(first + day);
      this.underworld.cool();
      this.politics.advance(day);
      this.realEstate.settle(day);
      this.company.advance(day);
      this.industry.advance(day);
      this.realEstate.mortgage.advanceThrough(day);
      this.market.advance(day);
      if (orchard?.state.partnership.agreed) orchard.partnership.settle(day);
      this.bank.settle(day);
      if (this.notify) {
        for (const [id, periods] of Object.entries(V.Finance.insurance.policies)) {
          const expires = periods.at(-1)?.end_day;
          if (expires === day || (expires === day + 1 && day === today)) this.notify({ day, topic: 'policy', data: { id, expires } });
        }
      }
      this.collection.mature(day);
      this.company.suite.advance(day);
      this.realEstate.staff.advance(day);
      // 晋升只检查当天真实结算后的账户，不用跳日终点的余额补算过去。
      if (V.Finance.adrian.career > 0 && V.Finance.adrian.career < 5) this.core.SugarCube.Wikifier.wikifyEval(`<<deadwood-reblooms-adrian-business-day ${day}>>`);
    }
    state.last_managed_day = today;
    this.company.suite.sync();
  }

  /** 扣除所有个人金融债务后的银行净存款，用于人物业务资格。 */
  public get netDeposit(): number {
    const bank = V.Finance.bank;
    return Math.max(
      0,
      bank.balance - bank.credit_debt - bank.loan_debt - (V.Finance.real_estate?.mortgage?.outstanding ?? 0) - V.Finance.collection.amount - (V.Finance.collection.advance?.amount ?? 0)
    );
  }

  // 房产金额已经以便士储存，此入口不再做英镑换算。
  public payFromBankPennies(amount: unknown, useReserve = false, day = Finance.day): FinanceResult {
    const bank = V.Finance.bank;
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
    if (Number.isSafeInteger(value) && value > 0) V.Finance.bank.balance += value;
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
    const bank = V.Finance.bank;
    const paid = Math.clamp(reserveDay === undefined ? bank.balance : this.spendable(bank, reserveDay), 0, value);
    bank.balance -= paid;
    return paid;
  }

  // 授权后优先用银行付租，不足部分由现金补上。原版 rentpay 继续负责扣款和统计。
  public prepareBaileyRent(amount: unknown): void {
    const total = Math.floor(Number(amount));
    const bank = V.Finance.bank;
    if (!bank.bailey_knows_account || Rent.pcFree || !Number.isSafeInteger(total) || total <= 0) return;
    const cash = Finance.cashOnHand;
    if (cash + bank.balance < total) return;
    const withdrawn = Math.min(bank.balance, total);
    bank.balance -= withdrawn;
    V.money = cash + withdrawn;
  }

  public refresh(source: 'counter' | 'phone' | 'load' = 'counter'): void {
    this.receipt.sync(source);
    this.core.SugarCube.Wikifier.wikifyEval('<<updatesidebarmoney>>');
    if (document.getElementById('deadwood-reblooms-finance-caption'))
      this.core.SugarCube.Wikifier.wikifyEval('<<replace "#deadwood-reblooms-finance-caption">><<deadwood-reblooms-finance-caption-content>><</replace>>');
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
