import Finance, { type BankState, type FinanceResult, type SharePledge } from '../../Finance';
import type { BusinessProject } from './Funding';
import terms from './Terms';

export default class Loan {
  public discount: () => number = () => 0;

  public constructor(private readonly finance: Finance) {}

  private get current(): boolean {
    const { bank, collection } = this.finance.state;
    return bank.credit_missed_payments === 0 && bank.loan_missed_payments === 0 && collection.amount === 0;
  }

  public get products(): readonly { days: number; baseWeeklyRate: number; weeklyRate: number }[] {
    const { shareholders } = this.finance.company;
    const boardDiscount = shareholders.director || shareholders.controller ? terms.directorLoanDiscount : 0;
    const discount = this.current ? Math.clamp(Math.max(this.discount(), boardDiscount), 0, 0.1) : 0;
    // 折扣乘法先消除浮点尾差，避免便士向上取整时多收一便士。
    return terms.loanProducts.map(product => ({ days: product.days, baseWeeklyRate: product.weeklyRate, weeklyRate: Number((product.weeklyRate * (1 - discount)).toFixed(8)) }));
  }

  public get payoff(): number {
    const bank = this.finance.state.bank;
    if (bank.loan_debt <= 0) return 0;
    return bank.loan_debt + Loan.interest(bank, Finance.day);
  }

  public business(project: BusinessProject, amount: number, site?: number): FinanceResult {
    return this.open(amount, 30, { project, site });
  }

  public limit(project?: BusinessProject): number {
    const base = this.finance.bank.limits.loan;
    return project === 'factory' && this.finance.company.executive && this.current ? Math.floor(base * terms.executiveFactoryLoanMultiplier) : base;
  }

  public pledge(symbol: string, count: unknown, amount: unknown): FinanceResult {
    if (!this.finance.state.brokerage.opened) return 'brokerage-required';
    if (
      V.passage !== 'Deadwood Reblooms Financial Centre Share Loan' ||
      V.replayScene ||
      V.statFreeze ||
      V.frozenValues ||
      V.possessed ||
      this.finance.core.get('StreetLife')?.heist.bankClosed ||
      !this.finance.open
    )
      return 'market-closed';
    this.finance.market.advance(Finance.day);
    return this.open(amount, 30, undefined, { symbol, shares: Number(count) });
  }

  public open(amount: unknown, term: unknown, funding?: { project: BusinessProject; site?: number }, pledge?: SharePledge): FinanceResult {
    const { bank, collection } = this.finance.state;
    const collateral = pledge && this.finance.market.pledgeLimit(pledge.symbol, pledge.shares);
    if (collateral === 0) return 'insufficient-shares';
    if (!bank.opened) return 'bank-required';
    if (bank.credit_missed_payments > 0 || collection.amount > 0) return 'credit-overdue';
    if (bank.loan_debt > 0) return 'loan-outstanding';
    const value = Finance.toPennies(amount);
    if (value == null) return 'invalid-amount';
    if (value > (collateral ?? this.limit(funding?.project))) return 'loan-limit';
    const days = Number(term);
    const product = this.products.find(option => option.days === days);
    if (!product) return 'invalid-term';
    if (funding) {
      if (!this.finance.funding.credit(funding.project, value, funding.site)) return 'invalid-amount';
    } else {
      if (!Number.isSafeInteger(bank.balance + value)) return 'invalid-amount';
      bank.balance += value;
    }
    bank.loan_debt = value;
    bank.loan_rate = product.weeklyRate;
    bank.loan_term = product.days;
    const growth = Math.pow(1 + product.weeklyRate, Math.ceil(product.days / 7));
    bank.loan_payment = Math.ceil((value * product.weeklyRate * growth) / (growth - 1));
    bank.loan_due_day = Finance.day + days;
    bank.loan_next_payment_day = Math.min(Finance.day + 7, bank.loan_due_day);
    bank.loan_interest_last_day = Finance.day;
    bank.loan_missed_payments = 0;
    bank.loan_project = funding?.project ?? null;
    bank.loan_pledge = pledge ?? null;
    return 'ok';
  }

  public repay(amount: unknown): FinanceResult {
    const bank = this.finance.state.bank;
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
    if (bank.loan_debt === 0) Loan.clear(bank);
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
        bank.loan_debt += Math.max(terms.loanLatePennies, Math.ceil((unpaid * terms.loanLatePercent) / 100));
        bank.loan_missed_payments++;
        // 两期不足额后转交追偿，原贷款清账，避免继续重复计息和扣款。
        if (bank.loan_missed_payments >= 2) {
          const remaining = bank.loan_debt - this.finance.market.realisePledge(bank.loan_debt, day);
          if (remaining > 0) this.finance.collection.add(remaining, 'bank', day);
          Loan.clear(bank);
          return;
        }
      }
      bank.loan_next_payment_day = Loan.next(day, bank.loan_due_day);
    }
    if (bank.loan_debt === 0) Loan.clear(bank);
  }

  private static interest(bank: BankState, day: number): number {
    const elapsed = Math.max(0, day - bank.loan_interest_last_day);
    const rate = bank.loan_rate * (day > bank.loan_due_day ? terms.loanOverdueMultiplier : 1);
    return Math.ceil((bank.loan_debt * rate * elapsed) / 7);
  }

  private static instalment(bank: BankState, day: number): number {
    return day >= bank.loan_due_day ? bank.loan_debt : Math.min(bank.loan_payment, bank.loan_debt);
  }

  private static next(day: number, maturity: number): number {
    return day < maturity ? Math.min(day + 7, maturity) : day + 7;
  }

  private static clear(bank: BankState): void {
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
}
