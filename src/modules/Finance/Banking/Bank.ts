import Finance, { type BankState, type FinanceResult } from '../../Finance';
import Loan from './Loan';
import Credit from './Credit';
import terms from './Terms';

export default class Bank {
  public readonly loan: Loan;
  public readonly credit: Credit;

  public constructor(private readonly finance: Finance) {
    this.loan = new Loan(finance);
    this.credit = new Credit(finance);
  }

  public get limits(): { credit: number; loan: number; atm: number } {
    const tier = terms.accountTiers[this.finance.state.bank.account_tier] ?? terms.accountTiers.current;
    return {
      credit: tier.credit * 100,
      loan: tier.loan * 100,
      atm: tier.atm * 100
    };
  }

  public open(): FinanceResult {
    const bank = this.finance.state.bank;
    if (bank.opened) return 'already-open';
    bank.opened = true;
    bank.opened_day = Finance.day;
    bank.bank_interest_last_day = Finance.day;
    Bank.tier(bank);
    return 'ok';
  }

  public debit(): FinanceResult {
    const bank = this.finance.state.bank;
    if (!bank.opened) return 'bank-required';
    if (bank.debit_card) return 'already-owned';
    bank.debit_card = true;
    return 'ok';
  }

  public deposit(amount: unknown, atm = false): FinanceResult {
    const finance = this.finance.state;
    const { bank } = finance;
    if (!bank.opened) return 'bank-required';
    if (atm && !bank.debit_card) return 'debit-required';
    const result = Finance.moveFunds(finance, amount, 'cash', 'bank');
    if (result === 'ok') Bank.tier(bank);
    return result;
  }

  public withdraw(amount: unknown, atm = false): FinanceResult {
    const finance = this.finance.state;
    const { bank } = finance;
    if (!bank.opened) return 'bank-required';
    if (atm && !bank.debit_card) return 'debit-required';
    const value = Finance.toPennies(amount);
    if (value == null) return 'invalid-amount';
    if (value > this.finance.availableBank) return 'insufficient-bank';
    if (!atm) return Finance.moveFunds(finance, amount, 'bank', 'cash');
    Bank.resetAtm(bank);
    if (bank.atm_withdrawn + value > this.limits.atm) return 'atm-limit';
    const result = Finance.moveFunds(finance, amount, 'bank', 'cash');
    if (result === 'ok') bank.atm_withdrawn += value;
    return result;
  }

  public settle(day: number): void {
    const bank = this.finance.state.bank;
    if (!bank.opened) bank.bank_interest_last_day = day;
    else {
      while (bank.bank_interest_last_day + 7 <= day) {
        if (bank.balance > 0) bank.balance += Math.floor(bank.balance * terms.depositWeeklyRate);
        bank.bank_interest_last_day += 7;
      }
    }
    this.loan.settle(bank, day);
    this.credit.settle(bank, day);
    Bank.tier(bank, day);
  }

  public static tier(bank: BankState, day = Finance.day): void {
    if (!bank.opened) return;
    const propertyDebt = V.Finance.real_estate?.mortgage?.outstanding ?? 0;
    const recoveryDebt = V.Finance.collection.amount;
    const netBalance = Math.max(0, bank.balance - bank.credit_debt - bank.loan_debt - propertyDebt - recoveryDebt);
    bank.peak_balance = Math.max(bank.peak_balance, netBalance);
    const age = Math.max(0, day - bank.opened_day);
    const cleanRecord = bank.credit_missed_payments === 0 && bank.loan_missed_payments === 0 && recoveryDebt === 0;
    if (!Object.hasOwn(terms.accountTiers, bank.account_tier)) bank.account_tier = 'current';
    if (cleanRecord) {
      for (const id of ['preferred', 'premier'] as const) {
        const tier = terms.accountTiers[id];
        if (tier.days > terms.accountTiers[bank.account_tier].days && age >= tier.days && bank.peak_balance >= tier.balance * 100) bank.account_tier = id;
      }
    }
    if (bank.payment_method === 'debit' && !bank.debit_card) bank.payment_method = 'cash';
    if (bank.payment_method === 'credit' && !bank.credit_card) bank.payment_method = 'cash';
  }

  public static resetAtm(bank: BankState): void {
    // Time.days 按开局时刻换日，weekday 按午夜变化，周额度统一按日历午夜计算。
    const weekDay = Math.clamp(Math.floor(Number(Time.weekDay) || 1), 1, 7);
    const day = Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay) - Math.floor(Time.startDate.timeStamp / TimeConstants.secondsPerDay);
    const week = day - (weekDay - 1);
    if (bank.atm_week >= week) return;
    bank.atm_week = week;
    bank.atm_withdrawn = 0;
  }
}
