import { earn } from '../Achievements';
import Finance, { type BankState, type FinanceResult, type SharePledge } from '../../Finance';
import type { FactoryState } from '../Industry/Industry';
import terms from './Terms';

export default class Loan {
  public discount: () => number = () => 0;

  public constructor(private readonly finance: Finance) {}

  private get current(): boolean {
    const { bank, collection } = V.Finance;
    return bank.credit_missed_payments === 0 && bank.loan_missed_payments === 0 && collection.amount === 0;
  }

  public get products(): readonly { days: number; base_weekly_rate: number; weekly_rate: number }[] {
    const { shareholders } = this.finance.company;
    const boardDiscount = shareholders.director || shareholders.controller ? terms.director_loan_discount : 0;
    const discount = this.current ? Math.clamp(Math.max(this.discount(), boardDiscount), 0, 0.1) : 0;
    // 折扣乘法先消除浮点尾差，避免便士向上取整时多收一便士。
    return terms.loan_products.map(product => ({ days: product.days, base_weekly_rate: product.weekly_rate, weekly_rate: Number((product.weekly_rate * (1 - discount)).toFixed(8)) }));
  }

  public get payoff(): number {
    const bank = V.Finance.bank;
    if (bank.loan_debt <= 0) return 0;
    return bank.loan_debt + Loan.interest(bank, Finance.day);
  }

  public get factories(): FactoryState[] {
    return this.finance.industry.owned.filter(factory => factory.wage_arrears === 0);
  }

  public restricted(factory: FactoryState): number {
    const funding = V.Finance.bank.factory_funding;
    return funding?.site === factory.site ? Math.max(0, funding.amount - Math.max(0, factory.spent - funding.spent)) : 0;
  }

  public limit(factory = false): number {
    const base = this.finance.bank.limits.loan;
    return factory && this.finance.company.executive && this.current ? Math.floor(base * terms.executive_factory_loan_multiplier) : base;
  }

  public pledge(symbol: string, count: unknown, amount: unknown): FinanceResult {
    if (!V.Finance.brokerage.opened) return 'brokerage-required';
    if (V.passage !== 'Deadwood Reblooms Financial Centre Share Loan' || V.replayScene || V.statFreeze || V.frozenValues || V.possessed || !this.finance.bank.accessible) return 'market-closed';
    this.finance.market.advance(Finance.day);
    return this.open(amount, 30, undefined, { symbol, shares: Number(count) });
  }

  public open(amount: unknown, term: unknown, site?: number, pledge?: SharePledge): FinanceResult {
    const { bank, collection } = V.Finance;
    const collateral = pledge && this.finance.market.pledgeLimit(pledge.symbol, pledge.shares);
    if (collateral === 0) return 'insufficient-shares';
    if (!bank.opened) return 'bank-required';
    if (bank.credit_missed_payments > 0 || collection.amount > 0) return 'credit-overdue';
    if (bank.loan_debt > 0) return 'loan-outstanding';
    const value = Finance.toPennies(amount);
    if (value == null) return 'invalid-amount';
    if (value > (collateral ?? this.limit(site !== undefined))) return 'loan-limit';
    const days = Number(term);
    const product = this.products.find(option => option.days === days);
    if (!product) return 'invalid-term';
    if (site !== undefined) {
      const factory = this.factories.find(item => item.site === site);
      if (!factory || V.replayScene || V.statFreeze || V.frozenValues || !Number.isSafeInteger(factory.cash + value)) return 'invalid-amount';
      factory.cash += value;
      bank.factory_funding = { site, amount: value, spent: factory.spent };
    } else {
      if (!Number.isSafeInteger(bank.balance + value)) return 'invalid-amount';
      bank.balance += value;
    }
    bank.loan_debt = value;
    bank.loan_rate = product.weekly_rate;
    bank.loan_term = product.days;
    const growth = Math.pow(1 + product.weekly_rate, Math.ceil(product.days / 7));
    bank.loan_payment = Math.ceil((value * product.weekly_rate * growth) / (growth - 1));
    bank.loan_due_day = Finance.day + days;
    bank.loan_next_payment_day = Math.min(Finance.day + 7, bank.loan_due_day);
    bank.loan_interest_last_day = Finance.day;
    bank.loan_missed_payments = 0;
    bank.loan_pledge = pledge ?? null;
    return 'ok';
  }

  public repay(amount: unknown): FinanceResult {
    const bank = V.Finance.bank;
    if (!bank.opened) return 'bank-required';
    if (bank.loan_debt <= 0) return 'no-debt';
    const value = Finance.toPennies(amount);
    if (value == null) return 'invalid-amount';
    // 提前还款时结清已经使用的天数，防止周扣款日前全额还款变成无息贷款。
    const day = Finance.day;
    const payoff = this.payoff;
    const interest = payoff - bank.loan_debt;
    const payment = Math.min(value, payoff);
    if (payment > bank.balance) return 'insufficient-bank';
    bank.loan_debt += interest;
    bank.loan_interest_last_day = day;
    bank.balance -= payment;
    bank.loan_debt -= payment;
    if (bank.loan_debt === 0) this.clear(bank);
    return 'ok';
  }

  public bills(bank: BankState, cutoff: number): number {
    if (!bank.loan_debt || bank.loan_next_payment_day > cutoff) return 0;
    const loan = { ...bank };
    let total = 0;
    for (let day = loan.loan_next_payment_day; day <= cutoff && loan.loan_debt > 0; day = Loan.next(day, loan.loan_due_day)) {
      loan.loan_debt += Loan.interest(loan, day);
      loan.loan_interest_last_day = day;
      const due = Loan.instalment(loan, day);
      total += due;
      loan.loan_debt -= due;
    }
    return total;
  }

  public settle(bank: BankState, currentDay: number): void {
    // 时间事件仍可每天触发，但银行只在周付款日和最终到期日计息、扣款。
    if (bank.loan_debt <= 0) return;
    while (bank.loan_debt > 0 && bank.loan_next_payment_day <= currentDay) {
      const day = bank.loan_next_payment_day;
      if (day > bank.loan_interest_last_day) {
        bank.loan_debt += Loan.interest(bank, day);
        bank.loan_interest_last_day = day;
      }
      const scheduled = Loan.instalment(bank, day);
      const paid = Math.min(bank.balance, scheduled);
      bank.balance -= paid;
      bank.loan_debt -= paid;
      if (paid < scheduled) {
        const unpaid = scheduled - paid;
        bank.loan_debt += Math.max(terms.loan_late_pennies, Math.ceil((unpaid * terms.loan_late_percent) / 100));
        bank.loan_missed_payments++;
        // 两期不足额后转交追偿，原贷款清账，避免继续重复计息和扣款。
        if (bank.loan_missed_payments >= 2) {
          const remaining = bank.loan_debt - this.finance.market.realisePledge(bank.loan_debt, day);
          if (remaining > 0) this.finance.collection.add(remaining, 'bank', day);
          this.finance.notify?.({ day, topic: 'loan', data: { scheduled, paid, remaining } });
          this.clear(bank);
          return;
        }
      }
      this.finance.notify?.({ day, topic: 'loan', data: { scheduled, paid } });
      bank.loan_next_payment_day = Loan.next(day, bank.loan_due_day);
    }
    if (bank.loan_debt === 0) this.clear(bank);
  }

  private static interest(bank: BankState, day: number): number {
    const elapsed = Math.max(0, day - bank.loan_interest_last_day);
    const rate = bank.loan_rate * (day > bank.loan_due_day ? terms.loan_overdue_multiplier : 1);
    return Math.ceil((bank.loan_debt * rate * elapsed) / 7);
  }

  private static instalment(bank: BankState, day: number): number {
    return day >= bank.loan_due_day ? bank.loan_debt : Math.min(bank.loan_payment, bank.loan_debt);
  }

  private static next(day: number, maturity: number): number {
    return day < maturity ? Math.min(day + 7, maturity) : day + 7;
  }

  private clear(bank: BankState): void {
    if (!bank.loan_debt && !bank.loan_missed_payments && bank.factory_funding && bank.factory_funding.amount >= terms.account_tiers.preferred.loan * 100) {
      earn(this.finance.core, 'Deadwood Reblooms Good Credit');
    }
    bank.factory_funding = null;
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
}
