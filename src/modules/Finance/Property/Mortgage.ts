import type Finance from '../../Finance';
import type { FinanceResult } from '../../Finance';

const LOAN_TERMS = [
  { days: 7, weekly_rate: 0.002 },
  { days: 30, weekly_rate: 0.0025 },
  { days: 60, weekly_rate: 0.003 },
  { days: 90, weekly_rate: 0.0035 }
];

// 房贷和持有成本固定在同一套规则内，房源价格与房间布局仍由 properties.yaml 提供。
const PROPERTY_TERMS = {
  down_payment_percent: 20,
  closing_fee_percent: 2,
  payment_reserve_weeks: 1,
  payment_reserve_percent: 5,
  term_days: 30,
  available_terms: LOAN_TERMS.map(term => term.days),
  collateral_percent: 60,
  late_fee_pennies: 2000,
  freeze_after_notice_days: 7,
  auction_after_freeze_days: 7,
  fight_extension_days: 7,
  freeze_fee_pennies: 50000,
  foreclosure_auction_percent: 80,
  voluntary_auction_percent: 75,
  voluntary_auction_days: 7,
  rental: {
    weekly_maintenance_percent: 0.105,
    minimum_condition: 50,
    condition_loss_per_week: 1,
    renovation_rent_bonus_percent: 20,
    renovation_cost_percent: 5,
    repair_cost_per_condition_percent: 0.05,
    max_renovation_level: 3
  }
};

export interface MortgageState {
  purpose: 'purchase' | 'cash';
  property_id: string;
  outstanding: number;
  arrears: number;
  weekly_payment: number;
  weekly_rate: number;
  next_payment_day: number;
  last_interest_day: number;
  last_day: number;
  maturity_day: number;
  stage: 'current' | 'notice' | 'frozen';
  notice_day: number | null;
  frozen_day: number | null;
  bailey_pending: boolean;
  fight_used: boolean;
}

type MortgageResult = FinanceResult | 'mortgage-outstanding' | 'mortgage-ineligible' | 'no-mortgage' | 'nothing-due';

class Mortgage {
  public readonly terms = PROPERTY_TERMS;

  public constructor(
    private readonly finance: Finance,
    private readonly onAuction: (propertyId: string, debt: number, day: number) => void
  ) {}

  public get current(): MortgageState | null {
    return V.Finance.real_estate.mortgage as MortgageState | null;
  }

  private set current(value: MortgageState | null) {
    V.Finance.real_estate.mortgage = value;
  }

  public get payoff(): number {
    const loan = this.current;
    return loan ? loan.outstanding + Mortgage.interest(loan, Mortgage.today) : 0;
  }

  public billsThrough(cutoff: number): number {
    const current = this.current;
    if (!current || current.next_payment_day > cutoff) return 0;
    const loan = { ...current };
    let total = 0;
    for (let day = loan.next_payment_day; day <= cutoff && loan.outstanding > 0; day = Mortgage.nextPaymentDay(loan, day)) {
      this.accrueInterest(loan, day);
      const due = Math.min(loan.outstanding, Mortgage.scheduled(loan, day, loan.outstanding) + loan.arrears);
      total += due;
      loan.outstanding -= due;
      loan.arrears = 0;
    }
    return total;
  }

  public rate(days = this.terms.term_days): number {
    return LOAN_TERMS.find(term => term.days === days)?.weekly_rate ?? LOAN_TERMS[1].weekly_rate;
  }

  public purchaseCosts(price: number, days = this.terms.term_days): { deposit: number; fee: number; weekly_payment: number; reserve: number } {
    const deposit = Math.ceil((price * this.terms.down_payment_percent) / 100);
    const principal = price - deposit;
    const { closing_fee_percent, payment_reserve_weeks } = this.terms;
    const weekly_payment = Mortgage.instalment(principal, Math.ceil(days / 7), this.rate(days));
    return {
      deposit,
      fee: Math.ceil((price * closing_fee_percent) / 100),
      weekly_payment,
      reserve: Math.min(weekly_payment * payment_reserve_weeks, Math.ceil((price * this.terms.payment_reserve_percent) / 100))
    };
  }

  private static instalment(principal: number, periods: number, rate: number): number {
    const growth = Math.pow(1 + rate, periods);
    return Math.ceil((principal * rate * growth) / (growth - 1));
  }

  public canStart(price: number, useCredit = false, days = this.terms.term_days): boolean {
    const bank = V.Finance.bank;
    if (
      !Number.isSafeInteger(price) ||
      price <= 0 ||
      !this.terms.available_terms.includes(days) ||
      this.current ||
      !bank.opened ||
      !bank.debit_card ||
      bank.loan_missed_payments > 0 ||
      bank.credit_missed_payments > 0 ||
      V.Finance.collection.amount > 0
    )
      return false;
    const { deposit, fee, reserve } = this.purchaseCosts(price, days);
    const bankReserve = fee + reserve;
    const available = this.finance.availableBank;
    if (available < bankReserve) return false;
    return useCredit ? this.finance.canPayWithCreditPennies(deposit, bankReserve) : available >= deposit + bankReserve;
  }

  public start(property_id: string, price: number, useCredit = false, days = this.terms.term_days): MortgageResult {
    if (this.current) return 'mortgage-outstanding';
    const bank = V.Finance.bank;
    if (!bank.opened) return 'bank-required';
    if (bank.loan_missed_payments > 0 || bank.credit_missed_payments > 0) return 'mortgage-ineligible';
    if (!this.canStart(price, useCredit, days)) return 'mortgage-ineligible';
    const { deposit, fee, weekly_payment, reserve } = this.purchaseCosts(price, days);
    const result = useCredit ? this.finance.payWithCreditPennies(deposit, fee + reserve) : this.finance.payFromBankPennies(deposit);
    if (result !== 'ok') return result;
    // canStart() 已检查银行余额。信用卡只补首付，手续费必须从银行账户划走。
    this.finance.payFromBankPennies(fee, true);
    // 价格、首付、本金和 weekly_payment 全部是便士。信用卡仅补首付差额，不进入房贷本金。
    const principal = price - deposit;
    const today = Mortgage.today;
    this.current = {
      purpose: 'purchase',
      property_id,
      outstanding: principal,
      arrears: 0,
      weekly_payment,
      weekly_rate: this.rate(days),
      next_payment_day: today + 7,
      last_interest_day: today,
      last_day: today,
      maturity_day: today + days,
      stage: 'current',
      notice_day: null,
      frozen_day: null,
      bailey_pending: false,
      fight_used: false
    };
    return 'ok';
  }

  public cashQuote(amount: number, days = this.terms.term_days): { fee: number; weekly_payment: number; net: number } {
    const weekly_payment = Mortgage.instalment(amount, Math.ceil(days / 7), this.rate(days));
    const fee = Math.ceil((amount * this.terms.closing_fee_percent) / 100);
    return { fee, weekly_payment, net: amount - fee };
  }

  public borrowAgainst(property_id: string, amount: number, maximum: number, days = this.terms.term_days): MortgageResult {
    const bank = V.Finance.bank;
    if (!bank.opened || !bank.debit_card || this.current || bank.loan_missed_payments > 0 || bank.credit_missed_payments > 0 || V.Finance.collection.amount > 0) return 'mortgage-ineligible';
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > maximum || !this.terms.available_terms.includes(days)) return 'invalid-amount';
    const { net, weekly_payment } = this.cashQuote(amount, days);
    if (bank.balance + net < weekly_payment) return 'mortgage-ineligible';
    const today = Mortgage.today;
    this.current = {
      purpose: 'cash',
      property_id,
      outstanding: amount,
      arrears: 0,
      weekly_payment,
      weekly_rate: this.rate(days),
      next_payment_day: today + 7,
      last_interest_day: today,
      last_day: today,
      maturity_day: today + days,
      stage: 'current',
      notice_day: null,
      frozen_day: null,
      bailey_pending: false,
      fight_used: false
    };
    this.finance.creditBankPennies(net);
    return 'ok';
  }

  public repay(which: 'arrears' | 'all', useCredit = false): MortgageResult {
    const loan = this.current;
    if (!loan) return 'no-mortgage';
    const amount = which === 'all' ? this.payoff : Math.min(loan.arrears, loan.outstanding);
    if (amount <= 0) return 'nothing-due';
    const result = useCredit ? this.finance.payWithCreditPennies(amount, 0, true) : this.finance.payFromBankPennies(amount, true);
    if (result !== 'ok') return result;
    this.applyPayment(amount);
    return 'ok';
  }

  public applySeizedRent(amount: number): void {
    if (!this.current || amount <= 0) return;
    const payment = Math.min(this.current.outstanding, amount);
    this.applyPayment(payment);
    this.finance.creditBankPennies(amount - payment);
  }

  private applyPayment(amount: number): void {
    const loan = this.current;
    if (!loan) return;
    // arrears 是 outstanding 中逾期部分的标记，不是第二笔独立债务，同一笔还款两者同时减少。
    loan.outstanding = Math.max(0, loan.outstanding - amount);
    loan.arrears = Math.max(0, loan.arrears - amount);
    if (loan.outstanding === 0) this.current = null;
    else if (loan.arrears === 0) Mortgage.clearDefault(loan);
  }

  public baileyAtDoor(property_id: string): boolean {
    const loan = this.current;
    return loan?.property_id === property_id && loan.stage === 'notice' && loan.bailey_pending;
  }

  public fightBailey(won: boolean): void {
    const loan = this.current;
    if (!loan || loan.stage !== 'notice') return;
    loan.bailey_pending = false;
    if (won && !loan.fight_used) {
      loan.fight_used = true;
      loan.notice_day = Mortgage.today + this.terms.fight_extension_days - this.terms.freeze_after_notice_days;
    } else this.freeze(loan, Mortgage.today);
  }

  public refuseBailey(): void {
    const loan = this.current;
    if (loan?.stage === 'notice') this.freeze(loan, Mortgage.today);
  }

  public advanceThrough(targetDay = Mortgage.today): void {
    const loan = this.current;
    if (!loan) return;
    const today = Math.clamp(Math.floor(targetDay), 0, Mortgage.today);
    for (let day = loan.last_day + 1; day <= today && this.current === loan; day++) {
      if (day >= loan.next_payment_day || day === loan.maturity_day) {
        this.accrueInterest(loan, day);
        // 每七天收一笔，到期日收取剩余本金与不足一周的利息。
        const scheduled = Mortgage.scheduled(loan, day, loan.outstanding);
        const due = Math.min(loan.outstanding, scheduled + loan.arrears);
        const paid = this.finance.collectBankPennies(due);
        loan.outstanding -= paid;
        // 到期应还全部余额，其中已包含旧欠款。逾期标记不能超过剩余债务。
        loan.arrears = Math.clamp(loan.arrears + scheduled - paid, 0, loan.outstanding);
        if (loan.outstanding === 0) {
          this.current = null;
          break;
        }
        if (loan.arrears > 0) {
          loan.outstanding += this.terms.late_fee_pennies;
          loan.arrears += this.terms.late_fee_pennies;
        } else Mortgage.clearDefault(loan);
        loan.next_payment_day = Mortgage.nextPaymentDay(loan, day);
      }
      if (loan.stage === 'current' && loan.arrears > 0) {
        loan.stage = 'notice';
        loan.notice_day = day;
        loan.bailey_pending = true;
      } else if (loan.stage === 'notice' && loan.notice_day !== null && day - loan.notice_day >= this.terms.freeze_after_notice_days) {
        this.freeze(loan, day);
      } else if (loan.stage === 'frozen' && loan.frozen_day !== null && day - loan.frozen_day >= this.terms.auction_after_freeze_days) {
        this.current = null;
        // 补算可能跨过多天，把实际拍卖日传给房产记录，而非读取补算结束后的当前日期。
        this.onAuction(loan.property_id, loan.outstanding, day);
      }
      loan.last_day = day;
    }
    if (this.current === loan) loan.last_day = today;
  }

  private accrueInterest(loan: MortgageState, day: number): void {
    if (day <= loan.last_interest_day) return;
    loan.outstanding += Mortgage.interest(loan, day);
    loan.last_interest_day = day;
  }

  private static interest(loan: MortgageState, day: number): number {
    const elapsedDays = Math.max(0, day - loan.last_interest_day);
    return Math.ceil((loan.outstanding * loan.weekly_rate * elapsedDays) / 7);
  }

  private static scheduled(loan: MortgageState, day: number, outstanding: number): number {
    return day >= loan.maturity_day ? outstanding : Math.min(outstanding, loan.weekly_payment);
  }

  private static nextPaymentDay(loan: MortgageState, day: number): number {
    return day < loan.maturity_day ? Math.min(day + 7, loan.maturity_day) : day + 7;
  }

  private freeze(loan: MortgageState, day: number): void {
    if (loan.stage === 'frozen') return;
    loan.stage = 'frozen';
    loan.frozen_day = day;
    loan.bailey_pending = false;
    loan.outstanding += this.terms.freeze_fee_pennies;
    loan.arrears += this.terms.freeze_fee_pennies;
  }

  private static clearDefault(loan: MortgageState): void {
    loan.stage = 'current';
    loan.notice_day = null;
    loan.frozen_day = null;
    loan.bailey_pending = false;
  }

  private static get today(): number {
    return Math.max(0, Math.floor(Number(Time.days) || 0));
  }
}

export default Mortgage;
