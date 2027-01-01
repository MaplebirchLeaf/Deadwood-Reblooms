import { spendPrice, cardBalance } from '@/compat';
import Finance, { type FinanceResult, type PaymentMethod } from '../../Finance';
import bankingTerms from './Terms';

export default class Payment {
  public static readonly price = spendPrice;

  public static canAfford(amount: number, source: string): boolean {
    const price = Payment.price(Math.floor(amount), source);
    return Number.isSafeInteger(price) && price >= 0 && (maplebirch.get('Finance')?.payment.available(source) ?? Math.max(Finance.cashOnHand, cardBalance(source))) >= price;
  }

  public constructor(private readonly finance: Finance) {}

  // 每笔交易只能选一个支付渠道，不把卡内余额和现金相加。
  public available(source: string): number {
    const wallet = Math.max(Finance.cashOnHand, cardBalance(source));
    if (!this.merchant(source)) return wallet;
    const { debit, credit } = this.limits;
    return Math.max(wallet, debit, credit);
  }

  public readonly canPay = Payment.canAfford;

  /** 逐笔试算，和实际付款一样允许下一笔改用另一种支付方式。 */
  public budget(source: string): (cost: number) => boolean {
    const funds = this.limits;
    let preferred = V.Finance.bank.payment_method;
    return cost => {
      const price = Payment.price(cost, source);
      const method = this.method(price, source, funds, preferred);
      if (!method) return false;
      funds[method] -= price;
      if (method !== 'cash') preferred = method;
      return true;
    };
  }

  private method(value: number, source: unknown, funds?: Record<PaymentMethod, number>, preferred = V.Finance.bank.payment_method): PaymentMethod | undefined {
    if (!this.merchant(source)) return (funds?.cash ?? Finance.cashOnHand) >= value ? 'cash' : undefined;
    const limits = funds ?? this.limits;
    const methods: PaymentMethod[] = [preferred, 'cash', 'debit', 'credit'];
    return methods.find(method => limits[method] >= value);
  }

  public select(method: unknown): FinanceResult {
    const bank = V.Finance.bank;
    if (method === 'debit' && !bank.debit_card) return 'debit-required';
    if (method === 'credit' && !bank.credit_card) return 'credit-required';
    if (method !== 'cash' && method !== 'debit' && method !== 'credit') return 'invalid-amount';
    bank.payment_method = method;
    return 'ok';
  }

  private get limits(): Record<PaymentMethod, number> {
    const { bank, collection } = V.Finance;
    return {
      cash: Finance.cashOnHand,
      debit: bank.debit_card ? this.finance.availableBank : 0,
      credit: bank.credit_card && bank.credit_missed_payments === 0 && collection.amount === 0 ? Math.max(0, this.finance.bank.limits.credit - bank.credit_debt) : 0
    };
  }

  private charge(amount: unknown, source: unknown): number {
    const value = Payment.price(Math.floor(Number(amount)), source);
    if (!Number.isSafeInteger(value) || value <= 0) return 0;
    const method = this.method(value, source);
    if (!method || method === 'cash') return 0;
    const { bank } = V.Finance;
    bank.payment_method = method;
    if (method === 'debit') bank.balance -= value;
    else this.finance.bank.credit.charge(bank, value);
    return value;
  }

  // 包装原版 money 宏：银行卡负责扣款，原宏以 recordOnly 保留消费统计。
  public preInit(): void {
    const charge = (amount: unknown, source: unknown) => this.charge(amount, source);
    const refresh = () => this.finance.refresh();
    this.finance.core.tool.wrap('money', function (next) {
      const [amountArg, sourceArg, optional] = this.args;
      const options = optional as { recordOnly?: boolean; cashOnly?: boolean } | undefined;
      const amount = Number(amountArg);
      const charged = !options?.recordOnly && !options?.cashOnly && amount < 0 ? charge(-amount, sourceArg) : 0;
      if (!charged) return next();
      const argumentCount = this.args.length;
      const originalAmount = this.args[0];
      this.args[0] = -charged;
      this.args[2] = { ...options, recordOnly: true };
      let result;
      try {
        result = next();
      } finally {
        this.args[0] = originalAmount;
        if (argumentCount > 2) this.args[2] = optional;
        this.args.length = argumentCount;
      }
      refresh();
      return result;
    });
  }

  public merchant(source: unknown): boolean {
    if (source === 'baileyRent') return false;
    // 地下武器商沿用原版试穿和结账宏，消费统计仍归入 clothes。
    if (source === 'clothes' && V.passage === 'Deadwood Reblooms Street Weapon Shop') return false;
    if (bankingTerms.merchants.locations.includes(String(V.location))) return true;
    if (!(typeof source === 'string' || source instanceof String)) return false;
    const name = String(source);
    return bankingTerms.merchants.sources.includes(name) || name.startsWith('hospital') || name.startsWith('pharmacy');
  }
}
