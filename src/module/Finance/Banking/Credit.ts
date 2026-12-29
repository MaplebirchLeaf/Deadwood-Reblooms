import Finance, { type BankState, type FinanceResult } from '../../Finance';
import terms from './Terms';

export default class Credit {
  public constructor(private readonly finance: Finance) {}

  public get nextPayment(): number {
    const debt = V.Finance.bank.credit_debt;
    return Credit.minimum(debt + Credit.interest(debt));
  }

  public issue(): FinanceResult {
    const bank = V.Finance.bank;
    if (!bank.opened) return 'bank-required';
    if (V.Finance.collection.amount > 0) return 'credit-overdue';
    if (bank.credit_card) return 'already-owned';
    bank.credit_card = true;
    return 'ok';
  }

  public advance(amount: unknown): FinanceResult {
    const bank = V.Finance.bank;
    if (!bank.opened) return 'bank-required';
    if (!bank.credit_card) return 'credit-required';
    if (bank.credit_missed_payments > 0 || V.Finance.collection.amount > 0) return 'credit-overdue';
    const value = Finance.toPennies(amount);
    if (value == null) return 'invalid-amount';
    const debt = Credit.withFee(value);
    if (debt > Math.max(0, this.finance.bank.limits.credit - bank.credit_debt)) return 'credit-limit';
    bank.balance += value;
    this.charge(bank, debt);
    return 'ok';
  }

  public repay(amount: unknown): FinanceResult {
    const bank = V.Finance.bank;
    if (!bank.opened) return 'bank-required';
    if (!bank.credit_card) return 'credit-required';
    if (bank.credit_debt <= 0) return 'no-debt';
    const value = Finance.toPennies(amount);
    if (value == null) return 'invalid-amount';
    const payment = Math.min(value, bank.credit_debt);
    if (payment > bank.balance) return 'insufficient-bank';
    bank.balance -= payment;
    bank.credit_debt -= payment;
    if (bank.credit_debt === 0) Credit.clear(bank);
    return 'ok';
  }

  public bills(bank: BankState, cutoff: number): number {
    let debt = bank.credit_debt;
    let total = 0;
    for (let day = bank.credit_due_day; day <= cutoff && debt > 0; day += terms.credit_billing_days) {
      debt += Credit.interest(debt);
      const due = Credit.minimum(debt);
      total += due;
      debt -= due;
    }
    return total;
  }

  // 房贷可用存款加取现，报价和扣款共用同一笔预留金额、手续费及信用额度。
  public quote(amount: number, keep = 0, reserve = false): FinanceResult | { deposit: number; debt: number } {
    const bank = V.Finance.bank;
    if (!bank.opened) return 'bank-required';
    if (!Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(keep) || keep < 0) return 'invalid-amount';
    const available = (reserve ? bank.balance : this.finance.availableBank) - keep;
    if (available < 0) return 'insufficient-bank';
    const deposit = Math.min(amount, available);
    if (deposit === amount) return bank.debit_card ? { deposit, debt: 0 } : 'debit-required';
    if (!bank.credit_card) return 'credit-required';
    if (bank.credit_missed_payments > 0 || V.Finance.collection.amount > 0) return 'credit-overdue';
    const debt = Credit.withFee(amount - deposit);
    if (bank.credit_debt + debt > this.finance.bank.limits.credit) return 'credit-limit';
    return { deposit, debt };
  }

  public pay(amount: number, keep = 0, reserve = false): FinanceResult {
    const quote = this.quote(amount, keep, reserve);
    if (typeof quote === 'string') return quote;
    const bank = V.Finance.bank;
    bank.balance -= quote.deposit;
    if (quote.debt) this.charge(bank, quote.debt);
    return 'ok';
  }

  public charge(bank: BankState, amount: number): void {
    if (bank.credit_debt <= 0) {
      bank.credit_due_day = Finance.day + terms.credit_billing_days;
    }
    bank.credit_debt += amount;
  }

  public settle(bank: BankState, currentDay: number): void {
    if (bank.credit_debt <= 0) {
      if (bank.credit_due_day > 0) Credit.clear(bank);
      return;
    }
    while (bank.credit_due_day <= currentDay && bank.credit_debt > 0) {
      bank.credit_debt += Credit.interest(bank.credit_debt);
      const minimum = Credit.minimum(bank.credit_debt);
      const paid = Math.min(bank.balance, minimum);
      bank.balance -= paid;
      bank.credit_debt -= paid;
      if (paid < minimum) {
        bank.credit_debt += terms.credit_late_pennies;
        bank.credit_missed_payments++;
        if (bank.credit_missed_payments >= 2) {
          this.finance.collection.add(bank.credit_debt, 'bank', bank.credit_due_day);
          this.finance.notify?.({ day: bank.credit_due_day, topic: 'credit', data: { scheduled: minimum, paid, remaining: bank.credit_debt } });
          Credit.clear(bank);
          bank.credit_card = false;
          return;
        }
      }
      this.finance.notify?.({ day: bank.credit_due_day, topic: 'credit', data: { scheduled: minimum, paid } });
      bank.credit_due_day += terms.credit_billing_days;
    }
    if (bank.credit_debt === 0) Credit.clear(bank);
  }

  private static clear(bank: BankState): void {
    bank.credit_debt = 0;
    bank.credit_due_day = 0;
    bank.credit_missed_payments = 0;
  }

  private static interest(debt: number): number {
    return Math.ceil(debt * terms.credit_weekly_rate);
  }

  private static minimum(debt: number): number {
    if (debt <= 0) return 0;
    return Math.clamp(Math.ceil((debt * terms.credit_minimum_percent) / 100), Math.min(debt, terms.credit_minimum_pennies), debt);
  }

  private static withFee(amount: number): number {
    return amount + Math.ceil((amount * terms.credit_advance_percent) / 100);
  }
}
