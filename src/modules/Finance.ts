import Module from './Module';
import Achievements from './Achievements';
import RealEstate, { type RealEstateState } from './Finance/Property/RealEstate';
import Securities, { type Security } from './Finance/Market/Securities';
import MarginTrading, { type MarginState } from './Finance/Market/MarginTrading';
import Newspaper, { type NewspaperState } from './Finance/Market/Newspaper';
import Market from './Finance/Market/Market';
import Orders, { type OrderState } from './Finance/Market/Orders';
import Industry, { type IndustryState } from './Finance/Industry/Industry';
import Orphanage, { type OrphanageState } from './Finance/Community/Orphanage';
import Donations, { type DonationsState } from './Finance/Community/Donations';
import Recognition, { type RecognitionState } from './Finance/Community/Recognition';
import Company, { type CompanyState } from './Finance/Company/Company';
import Collection, { type CollectionState } from './Finance/Banking/Collection';
import Funding, { type BusinessProject } from './Finance/Banking/Funding';
import Online from './Finance/Banking/Online';
import Insurance, { type InsuranceState } from './Finance/Insurance/Insurance';
import Medical from './Finance/Insurance/Medical';
import bankingTerms from '../assets/finance/banking.json';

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

type SharePledge = { symbol: string; shares: number };

type AccountTier = 'current' | 'preferred' | 'premier';
type PaymentMethod = 'cash' | 'debit' | 'credit';

interface BankState {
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
  collection: CollectionState;
  insurance: InsuranceState;
  medical_onset: number | null;
  last_result: string | null;
}

const PENCE_PER_POUND = 100;
// 账户金额与原版 $money 都以便士保存，产品额度以英镑写在表内，初始化时统一乘 100。
const ACCOUNT_TIERS = [
  { id: 'current', days: 0, balance: 0, credit: 1000, loan: 5000, atm: 2000 },
  { id: 'preferred', days: 7, balance: 5000, credit: 5000, loan: 20000, atm: 5000 },
  { id: 'premier', days: 30, balance: 25000, credit: 15000, loan: 50000, atm: 10000 }
] as const;
const MERCHANT_SOURCES = new Set([
  'adultShop',
  'arcade',
  'brothelCondoms',
  'cafe',
  'clothes',
  'cosmetics',
  'danceStudioLessons',
  'fishing',
  'furniture',
  'hairdressers',
  'lube',
  'orchard',
  'petShop',
  'pharmacy',
  'pub',
  'pubAlcohol',
  'pubPepperSpray',
  'ridingLessons',
  'schoolCondoms',
  'shopping',
  'spa',
  'supermarket',
  'tailor',
  'tattoo',
  'toyShop',
  'transport'
]);
const MERCHANT_LOCATIONS = new Set(['hospital', 'shopping_centre']);

const DEFAULT_FINANCE_STATE: FinanceState = {
  real_estate: RealEstate.defaults,
  adrian: {
    service_location: 'financial_centre',
    last_offence: '',
    last_visit: -1,
    visits: 0,
    last_chat: -1,
    account_discussed: false,
    home_discussed: false,
    career: 0,
    career_ready_day: 0,
    business_day: -1,
    business_days: 0
  },
  bank: {
    opened: false,
    opened_day: -1,
    account_tier: 'current',
    peak_balance: 0,
    payment_method: 'cash',
    balance: 0,
    reserve_bills: false,
    bailey_knows_account: false,
    debit_card: false,
    atm_withdrawn: 0,
    atm_week: -1,
    credit_card: false,
    credit_debt: 0,
    credit_due_day: 0,
    credit_missed_payments: 0,
    bank_interest_last_day: -1,
    loan_debt: 0,
    loan_payment: 0,
    loan_rate: 0,
    loan_term: 0,
    loan_due_day: 0,
    loan_next_payment_day: 0,
    loan_interest_last_day: -1,
    loan_missed_payments: 0,
    loan_project: null,
    loan_pledge: null,
    factory_funding: {}
  },
  brokerage: {
    opened: false,
    cash: 0,
    holdings: {},
    unsettled: null,
    costs: {},
    realised: 0,
    dividends: 0,
    dividend_day: -1,
    orders: Orders.defaults,
    margin: MarginTrading.defaults
  },
  market: {
    seed: 0,
    day: -1,
    prices: {},
    previous_prices: {},
    shares: {},
    history: [],
    company_events: null
  },
  newspaper: Newspaper.defaults,
  industry: Industry.defaults,
  orphanage: Orphanage.defaults,
  donations: Donations.defaults,
  company: Company.defaults,
  recognition: Recognition.defaults,
  collection: Collection.defaults,
  insurance: Insurance.defaults,
  medical_onset: null,
  last_result: null
};

class Finance extends Module {
  public readonly terms = bankingTerms;
  public readonly market = new Market(this);
  public readonly margin = new MarginTrading(this);
  public readonly newspaper = new Newspaper(this);
  public readonly industry = new Industry(this);
  public readonly orphanage = new Orphanage(this);
  public readonly donations = new Donations(this);
  public readonly recognition = new Recognition(this);
  public readonly company = new Company(this);
  public readonly collection = new Collection(this);
  public readonly funding = new Funding(this);
  public readonly online = new Online(this);
  public readonly insurance = new Insurance(this);
  public readonly medical = new Medical(this);
  public loanDiscount: () => number = () => 0;
  public readonly realEstate: RealEstate;

  public constructor(core: typeof maplebirch) {
    super(core, 'Finance', DEFAULT_FINANCE_STATE);
    this.realEstate = new RealEstate(core, this);
  }

  public get loanProducts(): readonly { days: number; baseWeeklyRate: number; weeklyRate: number }[] {
    const discount = Math.clamp(this.loanDiscount(), 0, 0.1);
    // 折扣乘法先消除浮点尾差，避免便士向上取整时多收一便士。
    return bankingTerms.loanProducts.map(product => ({ days: product.days, baseWeeklyRate: product.weeklyRate, weeklyRate: Number((product.weeklyRate * (1 - discount)).toFixed(8)) }));
  }

  public get state(): FinanceState {
    return Finance.ensureState(this.market.catalog);
  }

  public get creditMinimumPayment(): number {
    return Finance.creditMinimumPayment(this.state.bank.credit_debt);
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
    return this.upcoming(this.state.bank, Finance.currentDay);
  }

  private upcoming(bank: BankState, day: number): number {
    const cutoff = day + 7;
    let total = this.realEstate.mortgage.billsThrough(cutoff);
    if (bank.loan_debt > 0 && bank.loan_next_payment_day <= cutoff) {
      const loan = { ...bank };
      for (let day = loan.loan_next_payment_day; day <= cutoff && loan.loan_debt > 0; day = Finance.nextLoanPaymentDay(day, loan.loan_due_day)) {
        loan.loan_debt += Finance.loanInterest(loan, day);
        loan.loan_interest_last_day = day;
        const due = Finance.loanScheduled(loan, day);
        total += due;
        loan.loan_debt -= due;
      }
    }
    let credit = bank.credit_debt;
    for (let day = bank.credit_due_day; day <= cutoff && credit > 0; day += bankingTerms.creditBillingDays) {
      credit += Finance.creditInterest(credit);
      const due = Finance.creditMinimumPayment(credit);
      total += due;
      credit -= due;
    }
    return total;
  }

  private spendable(bank: BankState, day = Finance.currentDay): number {
    return bank.reserve_bills ? Math.max(0, bank.balance - this.upcoming(bank, day)) : bank.balance;
  }

  public get loanPayoff(): number {
    const bank = this.state.bank;
    if (bank.loan_debt <= 0) return 0;
    return bank.loan_debt + Finance.loanInterest(bank, Finance.currentDay);
  }

  public get accountLimits(): { credit: number; loan: number; atm: number } {
    const tier = ACCOUNT_TIERS.find(item => item.id === this.state.bank.account_tier) ?? ACCOUNT_TIERS[0];
    return {
      credit: tier.credit * PENCE_PER_POUND,
      loan: tier.loan * PENCE_PER_POUND,
      atm: tier.atm * PENCE_PER_POUND
    };
  }

  public override preInit(): void {
    super.preInit();
    Achievements(this.core, 'Finance');
    this.realEstate.preInit();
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
    // 行情在时间事件里刷新。银行周账务由房地产逐日推进，保持批量跳日时的真实顺序。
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
    if (!V.Finance || V.replayScene || V.statFreeze || Finance.currentDay < V.Finance.market.day) return;
    // 行情仍按游戏时间事件刷新，个人债务由房产结算循环按日期推进。
    Finance.updateAccountTier(this.state.bank);
    Finance.resetAtmLimit(this.state.bank);
    this.market.advance(Finance.currentDay);
  }

  public advanceBankThrough(day: number): void {
    // 每处理完一天的房租和房贷，才处理同一天的存款、个人贷款和信用卡。
    this.market.advance(day);
    const bank = this.state.bank;
    if (!bank.opened) bank.bank_interest_last_day = day;
    else {
      while (bank.bank_interest_last_day + 7 <= day) {
        if (bank.balance > 0) bank.balance += Math.floor(bank.balance * bankingTerms.depositWeeklyRate);
        bank.bank_interest_last_day += 7;
      }
    }
    this.advanceLoan(bank, day);
    this.advanceCredit(bank, day);
    Finance.updateAccountTier(bank, day);
  }

  /** 扣除所有个人金融债务后的银行净存款，用于人物业务资格。 */
  public get netDeposit(): number {
    const bank = this.state.bank;
    return Math.max(0, bank.balance - bank.credit_debt - bank.loan_debt - (V.Finance.real_estate?.mortgage?.outstanding ?? 0) - this.state.collection.amount);
  }

  // 银行业务
  public openBankAccount(): FinanceResult {
    const bank = this.state.bank;
    if (bank.opened) return 'already-open';
    bank.opened = true;
    bank.opened_day = Finance.currentDay;
    bank.bank_interest_last_day = Finance.currentDay;
    Finance.updateAccountTier(bank);
    return 'ok';
  }

  public issueDebitCard(): FinanceResult {
    const bank = this.state.bank;
    if (!bank.opened) return 'bank-required';
    if (bank.debit_card) return 'already-owned';
    bank.debit_card = true;
    return 'ok';
  }

  public issueCreditCard(): FinanceResult {
    const bank = this.state.bank;
    if (!bank.opened) return 'bank-required';
    if (this.state.collection.amount > 0) return 'credit-overdue';
    if (bank.credit_card) return 'already-owned';
    bank.credit_card = true;
    return 'ok';
  }

  public deposit(amount: unknown, atm = false): FinanceResult {
    const finance = this.state;
    const { bank } = finance;
    if (!bank.opened) return 'bank-required';
    if (atm && !bank.debit_card) return 'debit-required';
    const result = Finance.moveFunds(finance, amount, 'cash', 'bank');
    if (result === 'ok') Finance.updateAccountTier(bank);
    return result;
  }

  public withdraw(amount: unknown, atm = false): FinanceResult {
    const finance = this.state;
    const { bank } = finance;
    if (!bank.opened) return 'bank-required';
    if (atm && !bank.debit_card) return 'debit-required';
    const value = Finance.toPennies(amount);
    if (value == null) return 'invalid-amount';
    if (value > this.spendable(bank)) return 'insufficient-bank';
    if (!atm) return Finance.moveFunds(finance, amount, 'bank', 'cash');
    Finance.resetAtmLimit(bank);
    if (bank.atm_withdrawn + value > this.accountLimits.atm) return 'atm-limit';
    const result = Finance.moveFunds(finance, amount, 'bank', 'cash');
    if (result === 'ok') bank.atm_withdrawn += value;
    return result;
  }

  // 房产金额已经以便士储存，此入口不再做英镑换算。
  public payFromBankPennies(amount: unknown, useReserve = false, day = Finance.currentDay): FinanceResult {
    const bank = this.state.bank;
    if (!bank.opened) return 'bank-required';
    if (!bank.debit_card) return 'debit-required';
    const value = Number(amount);
    if (!Number.isSafeInteger(value) || value <= 0) return 'invalid-amount';
    if ((useReserve ? bank.balance : this.spendable(bank, day)) < value) return 'insufficient-bank';
    bank.balance -= value;
    return 'ok';
  }

  public canPayWithCreditPennies(amount: unknown, keepBalance = 0): boolean {
    const value = Number(amount);
    const bank = this.state.bank;
    if (!bank.opened || !Number.isSafeInteger(value) || value <= 0 || !Number.isSafeInteger(keepBalance) || keepBalance < 0) return false;
    const available = this.spendable(bank) - keepBalance;
    if (available < 0) return false;
    if (available >= value) return true;
    if (!bank.credit_card || bank.credit_missed_payments > 0 || this.state.collection.amount > 0) return false;
    return bank.credit_debt + Finance.addPercentage(value - available, bankingTerms.creditAdvancePercent) <= this.accountLimits.credit;
  }

  // 房贷首付另留手续费和准备金。实际偿还旧债时可动用账单预留。
  public payWithCreditPennies(amount: unknown, keepBalance = 0, useReserve = false): FinanceResult {
    const value = Number(amount);
    const bank = this.state.bank;
    if (!bank.opened) return 'bank-required';
    if (!Number.isSafeInteger(value) || value <= 0 || !Number.isSafeInteger(keepBalance) || keepBalance < 0) return 'invalid-amount';
    const available = (useReserve ? bank.balance : this.spendable(bank)) - keepBalance;
    if (available < 0) return 'insufficient-bank';
    if (available >= value) return this.payFromBankPennies(value, useReserve);
    if (!bank.credit_card) return 'credit-required';
    if (bank.credit_missed_payments > 0 || this.state.collection.amount > 0) return 'credit-overdue';
    const advance = value - available;
    const debt = Finance.addPercentage(advance, bankingTerms.creditAdvancePercent);
    if (bank.credit_debt + debt > this.accountLimits.credit) return 'credit-limit';
    Finance.addCreditDebt(bank, debt);
    bank.balance -= available;
    return 'ok';
  }

  public creditBankPennies(amount: unknown): void {
    const value = Number(amount);
    if (Number.isSafeInteger(value) && value > 0) this.state.bank.balance += value;
  }

  public collectBankPennies(amount: unknown): number {
    // 周期费用允许部分收取，调用方负责记录剩余欠款或房况损失。
    const value = Number(amount);
    if (!Number.isSafeInteger(value) || value <= 0) return 0;
    const bank = this.state.bank;
    const paid = Math.clamp(bank.balance, 0, value);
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

  public creditAdvance(amount: unknown): FinanceResult {
    const bank = this.state.bank;
    if (!bank.opened) return 'bank-required';
    if (!bank.credit_card) return 'credit-required';
    if (bank.credit_missed_payments > 0 || this.state.collection.amount > 0) return 'credit-overdue';
    const value = Finance.toPennies(amount);
    if (value == null) return 'invalid-amount';
    const debt = Finance.addPercentage(value, bankingTerms.creditAdvancePercent);
    if (debt > Math.max(0, this.accountLimits.credit - bank.credit_debt)) return 'credit-limit';
    bank.balance += value;
    Finance.addCreditDebt(bank, debt);
    return 'ok';
  }

  public repayCredit(amount: unknown): FinanceResult {
    const bank = this.state.bank;
    if (!bank.opened) return 'bank-required';
    if (!bank.credit_card) return 'credit-required';
    if (bank.credit_debt <= 0) return 'no-debt';
    const value = Finance.toPennies(amount);
    if (value == null) return 'invalid-amount';
    const payment = Math.min(value, bank.credit_debt);
    if (payment > bank.balance) return 'insufficient-bank';
    bank.balance -= payment;
    bank.credit_debt -= payment;
    if (bank.credit_debt === 0) Finance.clearCredit(bank);
    return 'ok';
  }

  public takeLoan(amount: unknown, term: unknown): FinanceResult {
    return this.openLoan(amount, term);
  }

  public takeBusinessLoan(project: BusinessProject, amount: number, site?: number): FinanceResult {
    return this.openLoan(amount, 30, { project, site });
  }

  public takeShareLoan(symbol: string, count: unknown, amount: unknown): FinanceResult {
    if (!this.state.brokerage.opened) return 'brokerage-required';
    if (
      V.passage !== 'Deadwood Reblooms Financial Centre Share Loan' ||
      V.replayScene ||
      V.statFreeze ||
      V.frozenValues ||
      V.possessed ||
      this.core.get('StreetLife')?.heist.bankClosed ||
      Time.weekDay < 2 ||
      Time.weekDay > 6 ||
      Time.hour < 9 ||
      Time.hour >= 17
    )
      return 'market-closed';
    this.market.advance(Finance.currentDay);
    const shares = Number(count);
    if (!this.market.pledgeLimit(symbol, shares)) return 'insufficient-shares';
    return this.openLoan(amount, 30, undefined, { symbol, shares });
  }

  private openLoan(amount: unknown, term: unknown, funding?: { project: BusinessProject; site?: number }, pledge?: SharePledge): FinanceResult {
    const bank = this.state.bank;
    if (!bank.opened) return 'bank-required';
    if (bank.credit_missed_payments > 0 || this.state.collection.amount > 0) return 'credit-overdue';
    if (bank.loan_debt > 0) return 'loan-outstanding';
    const value = Finance.toPennies(amount);
    if (value == null) return 'invalid-amount';
    if (value > (pledge ? this.market.pledgeLimit(pledge.symbol, pledge.shares) : this.accountLimits.loan)) return 'loan-limit';
    const days = Number(term);
    const product = this.loanProducts.find(option => option.days === days);
    if (!product) return 'invalid-term';
    if (funding) {
      if (!this.funding.credit(funding.project, value, funding.site)) return 'invalid-amount';
    } else {
      if (!Number.isSafeInteger(bank.balance + value)) return 'invalid-amount';
      bank.balance += value;
    }
    bank.loan_debt = value;
    bank.loan_rate = product.weeklyRate;
    bank.loan_term = product.days;
    const growth = Math.pow(1 + product.weeklyRate, Math.ceil(product.days / 7));
    bank.loan_payment = Math.ceil((value * product.weeklyRate * growth) / (growth - 1));
    bank.loan_due_day = Finance.currentDay + days;
    bank.loan_next_payment_day = Math.min(Finance.currentDay + 7, bank.loan_due_day);
    bank.loan_interest_last_day = Finance.currentDay;
    bank.loan_missed_payments = 0;
    bank.loan_project = funding?.project ?? null;
    bank.loan_pledge = pledge ?? null;
    return 'ok';
  }

  public repayLoan(amount: unknown): FinanceResult {
    const bank = this.state.bank;
    if (!bank.opened) return 'bank-required';
    if (bank.loan_debt <= 0) return 'no-debt';
    const value = Finance.toPennies(amount);
    if (value == null) return 'invalid-amount';
    // 提前还款时结清已经使用的天数，防止周扣款日前全额还款变成无息贷款。
    const day = Finance.currentDay;
    const payoff = this.loanPayoff;
    const interest = payoff - bank.loan_debt;
    const payment = Math.min(value, payoff);
    if (payment > bank.balance) return 'insufficient-bank';
    bank.loan_debt += interest;
    bank.loan_interest_last_day = day;
    bank.balance -= payment;
    bank.loan_debt -= payment;
    if (bank.loan_debt === 0) Finance.clearLoan(bank);
    return 'ok';
  }

  // 证券账户与交易
  public openBrokerageAccount(): FinanceResult {
    const { bank, brokerage } = this.state;
    if (!bank.opened) return 'bank-required';
    if (brokerage.opened) return 'already-open';
    brokerage.opened = true;
    brokerage.dividend_day = Finance.currentDay;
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
    if (result === 'ok') Finance.updateAccountTier(bank);
    return result;
  }

  public canPay(amount: unknown, source?: unknown): boolean {
    const value = this.purchasePrice(Math.floor(Number(amount)), source);
    if (!Number.isSafeInteger(value) || value < 0) return false;
    if (source != null && !Finance.isMerchantSource(source)) return Finance.cashOnHand >= value;
    return this.choosePayment(value) != null;
  }

  public purchasePrice(amount: number, _source?: unknown): number {
    return amount;
  }

  public paymentBalance(source?: unknown): number {
    const cash = Finance.cashOnHand;
    if (source != null && !Finance.isMerchantSource(source)) return cash;
    const bank = this.state.bank;
    const debit = bank.debit_card ? this.spendable(bank) : 0;
    const credit = bank.credit_card && bank.credit_missed_payments === 0 && this.state.collection.amount === 0 ? Math.max(0, this.accountLimits.credit - bank.credit_debt) : 0;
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

  private choosePayment(value: number): PaymentMethod | null {
    const bank = this.state.bank;
    const available: Record<PaymentMethod, boolean> = {
      cash: Finance.cashOnHand >= value,
      debit: bank.debit_card && this.spendable(bank) >= value,
      credit: bank.credit_card && bank.credit_missed_payments === 0 && this.state.collection.amount === 0 && bank.credit_debt + value <= this.accountLimits.credit
    };
    const methods: PaymentMethod[] = [bank.payment_method, 'cash', 'debit', 'credit'];
    return methods.find(method => available[method]) ?? null;
  }

  private charge(amount: unknown, source: unknown): number {
    const value = this.purchasePrice(Math.floor(Number(amount)), source);
    const bank = this.state.bank;
    if (!Number.isSafeInteger(value) || value <= 0 || !Finance.isMerchantSource(source)) return 0;
    const method = this.choosePayment(value);
    if (method) bank.payment_method = method;
    if (method === 'debit') bank.balance -= value;
    else if (method === 'credit') Finance.addCreditDebt(bank, value);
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

  private static ensureState(securities: readonly Security[]): FinanceState {
    // 账户和行情始终读取当前 V，不把可变状态放进 setup 或模块实例。
    const finance = V.Finance as FinanceState;
    if (finance.market.day < 0) finance.market.day = Finance.currentDay;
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
    if (!V.replayScene && !V.statFreeze && Finance.currentDay >= finance.market.day) {
      if (finance.real_estate.last_managed_day >= Finance.currentDay) Finance.updateAccountTier(finance.bank);
      Finance.resetAtmLimit(finance.bank);
    }
    return finance;
  }

  // 金额换算与转账
  private static get cashOnHand(): number {
    const cash = Math.floor(Number(V.money));
    return Number.isFinite(cash) ? Math.max(0, cash) : 0;
  }

  private static toPennies(value: unknown): number | null {
    const amount = Math.round(Number(value) * PENCE_PER_POUND);
    return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
  }

  private static addPercentage(amount: number, percent: number): number {
    return amount + Math.ceil((amount * percent) / 100);
  }

  private static get currentDay(): number {
    return Math.max(0, Math.floor(Number(Time.days) || 0));
  }

  private static resetAtmLimit(bank: BankState): void {
    // Time.days 按开局时刻换日，weekday 按午夜变化，周额度统一按日历午夜计算。
    const weekDay = Math.clamp(Math.floor(Number(Time.weekDay) || 1), 1, 7);
    const day = Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay) - Math.floor(Time.startDate.timeStamp / TimeConstants.secondsPerDay);
    const week = day - (weekDay - 1);
    if (bank.atm_week >= week) return;
    bank.atm_week = week;
    bank.atm_withdrawn = 0;
  }

  private static isMerchantSource(source: unknown): boolean {
    if (MERCHANT_LOCATIONS.has(String(V.location))) return true;
    if (!(typeof source === 'string' || source instanceof String)) return false;
    const name = String(source);
    return MERCHANT_SOURCES.has(name) || name.startsWith('hospital') || name.startsWith('pharmacy');
  }

  private static updateAccountTier(bank: BankState, day = Finance.currentDay): void {
    if (!bank.opened) return;
    const propertyDebt = V.Finance.real_estate?.mortgage?.outstanding ?? 0;
    const recoveryDebt = V.Finance.collection.amount;
    const netBalance = Math.max(0, bank.balance - bank.credit_debt - bank.loan_debt - propertyDebt - recoveryDebt);
    bank.peak_balance = Math.max(bank.peak_balance, netBalance);
    const age = Math.max(0, day - bank.opened_day);
    const cleanRecord = bank.credit_missed_payments === 0 && bank.loan_missed_payments === 0 && recoveryDebt === 0;
    const current = Math.max(
      0,
      ACCOUNT_TIERS.findIndex(tier => tier.id === bank.account_tier)
    );
    let next = current;
    if (cleanRecord) {
      for (let index = current + 1; index < ACCOUNT_TIERS.length; index++) {
        const tier = ACCOUNT_TIERS[index];
        if (age >= tier.days && bank.peak_balance >= tier.balance * PENCE_PER_POUND) next = index;
      }
    }
    const tier = ACCOUNT_TIERS[next];
    bank.account_tier = tier.id;
    if (bank.payment_method === 'debit' && !bank.debit_card) bank.payment_method = 'cash';
    if (bank.payment_method === 'credit' && !bank.credit_card) bank.payment_method = 'cash';
  }

  private static clearLoan(bank: BankState): void {
    bank.loan_project = null;
    bank.loan_pledge = null;
    bank.loan_debt = 0;
    bank.loan_payment = 0;
    bank.loan_rate = 0;
    bank.loan_term = 0;
    bank.loan_due_day = 0;
    bank.loan_next_payment_day = 0;
    bank.loan_interest_last_day = -1;
    bank.loan_missed_payments = 0;
  }

  private static clearCredit(bank: BankState): void {
    bank.credit_debt = 0;
    bank.credit_due_day = 0;
    bank.credit_missed_payments = 0;
  }

  private static addCreditDebt(bank: BankState, amount: number): void {
    if (bank.credit_debt <= 0) {
      bank.credit_due_day = Finance.currentDay + bankingTerms.creditBillingDays;
    }
    bank.credit_debt += amount;
  }

  private static creditMinimumPayment(debt: number): number {
    if (debt <= 0) return 0;
    return Math.clamp(Math.ceil((debt * bankingTerms.creditMinimumPercent) / 100), Math.min(debt, bankingTerms.creditMinimumPennies), debt);
  }

  private static creditInterest(debt: number): number {
    return Math.ceil(debt * bankingTerms.creditWeeklyRate);
  }

  private static loanInterest(bank: BankState, day: number): number {
    const elapsed = Math.max(0, day - bank.loan_interest_last_day);
    const rate = bank.loan_rate * (day > bank.loan_due_day ? bankingTerms.loanOverdueMultiplier : 1);
    return Math.ceil((bank.loan_debt * rate * elapsed) / 7);
  }

  private static loanScheduled(bank: BankState, day: number): number {
    return day >= bank.loan_due_day ? bank.loan_debt : Math.min(bank.loan_payment, bank.loan_debt);
  }

  private static nextLoanPaymentDay(day: number, maturity: number): number {
    return day < maturity ? Math.min(day + 7, maturity) : day + 7;
  }

  private advanceLoan(bank: BankState, currentDay: number): void {
    // 时间事件仍可每天触发，但银行只在周付款日和最终到期日计息、扣款。
    if (bank.loan_debt <= 0) return;
    while (bank.loan_debt > 0 && bank.loan_next_payment_day <= currentDay) {
      const day = bank.loan_next_payment_day;
      if (day > bank.loan_interest_last_day) {
        bank.loan_debt += Finance.loanInterest(bank, day);
        bank.loan_interest_last_day = day;
      }
      const scheduled = Finance.loanScheduled(bank, day);
      const paid = Math.min(bank.balance, scheduled);
      bank.balance -= paid;
      bank.loan_debt -= paid;
      if (paid < scheduled) {
        const unpaid = scheduled - paid;
        bank.loan_debt += Math.max(bankingTerms.loanLatePennies, Math.ceil((unpaid * bankingTerms.loanLatePercent) / 100));
        bank.loan_missed_payments++;
        // 两期不足额后转交追偿，原贷款清账，避免继续重复计息和扣款。
        if (bank.loan_missed_payments >= 2) {
          const remaining = bank.loan_debt - this.market.realisePledge(bank.loan_debt, day);
          if (remaining > 0) this.collection.add(remaining, 'bank', day);
          Finance.clearLoan(bank);
          break;
        }
      }
      bank.loan_next_payment_day = Finance.nextLoanPaymentDay(day, bank.loan_due_day);
    }
    if (bank.loan_debt === 0) Finance.clearLoan(bank);
  }

  private advanceCredit(bank: BankState, currentDay: number): void {
    if (bank.credit_debt <= 0) {
      if (bank.credit_due_day > 0) Finance.clearCredit(bank);
      return;
    }
    while (bank.credit_due_day <= currentDay && bank.credit_debt > 0) {
      bank.credit_debt += Finance.creditInterest(bank.credit_debt);
      const minimum = Finance.creditMinimumPayment(bank.credit_debt);
      const paid = Math.min(bank.balance, minimum);
      bank.balance -= paid;
      bank.credit_debt -= paid;
      if (paid < minimum) {
        bank.credit_debt += bankingTerms.creditLatePennies;
        bank.credit_missed_payments++;
        if (bank.credit_missed_payments >= 2) {
          this.collection.add(bank.credit_debt, 'bank', bank.credit_due_day);
          Finance.clearCredit(bank);
          bank.credit_card = false;
          break;
        }
      }
      bank.credit_due_day += bankingTerms.creditBillingDays;
    }
    if (bank.credit_debt === 0) Finance.clearCredit(bank);
  }

  private static moveFunds(finance: FinanceState, amount: unknown, source: 'cash' | 'bank' | 'brokerage', target: 'cash' | 'bank' | 'brokerage'): FinanceResult {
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
