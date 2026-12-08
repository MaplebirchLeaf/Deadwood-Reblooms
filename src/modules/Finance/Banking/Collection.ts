import marketTerms from '../../../assets/finance/market/trading.json';
import Finance, { type FinanceState } from '../../Finance';
import bankingTerms from './Terms';

type AdvanceSource = 'bailey' | 'casino';

export interface CollectionState {
  amount: number;
  due_day: number;
  source: 'mortgage' | 'margin' | 'bank' | 'transport' | 'inspection' | 'mixed' | AdvanceSource;
  advance: { source: AdvanceSource; amount: number; due_day: number } | null;
  casino_amount: number;
  destination: 'farm' | 'brothel' | null;
  extended: boolean;
  encounter_day: number;
}

export default class Collection {
  public readonly terms = bankingTerms.advance;

  public constructor(private readonly finance: Finance) {}

  public preInit(): void {
    const { core } = this.finance;
    // 追债只在小镇街道遇到，神殿、农场、战斗和昏厥流程不插入金融事件。
    core.dynamic.regStateEvent('gate', 'deadwood-reblooms-finance-collection', {
      extra: { passage: ['High Street'] },
      forceExit: true,
      cond: () => !!V.Finance && core.get('Finance')!.collection.encounter,
      output: 'deadwood-reblooms-finance-collection-gate'
    });
  }

  private get state(): CollectionState {
    return this.finance.state.collection;
  }

  /** 交易跳空与拍卖差额不挤进信用卡额度，也不被下一笔贷款覆盖。 */
  public add(amount: number, source: CollectionState['source'], day: number): void {
    Collection.accrue(this.finance.state, amount, source, day);
  }

  /** 已发生的费用写入存档，即使结算旧行程时金融模块已关闭。 */
  public static accrue(finance: FinanceState, amount: number, source: CollectionState['source'], day: number): void {
    if (!Number.isSafeInteger(amount) || amount <= 0) return;
    const debt = finance.collection;
    const dueDay = day + (source === 'bailey' || source === 'casino' ? bankingTerms.advance.grace : marketTerms.collection_days);
    if (debt.amount === 0) {
      debt.due_day = dueDay;
      debt.extended = false;
      debt.destination = null;
    } else if (!debt.extended) debt.due_day = Math.min(debt.due_day, dueDay);
    debt.source = debt.amount > 0 && debt.source !== source ? 'mixed' : source;
    debt.amount += amount;
    if (source === 'casino') debt.casino_amount += amount;
    const recovery = finance.brokerage.margin.recovery;
    if (recovery) recovery.repaid = false;
  }

  public get advance() {
    return this.state.advance;
  }

  public get canBorrow(): boolean {
    return !this.advance && this.state.amount === 0 && !V.statFreeze && !V.replayScene;
  }

  public borrow(source: AdvanceSource): boolean {
    if (!this.canBorrow) return false;
    this.state.advance = {
      source,
      amount: this.terms[source].repayment,
      due_day: Finance.day + this.terms.days
    };
    return true;
  }

  public mature(day: number): void {
    const advance = this.advance;
    if (!advance || day < advance.due_day) return;
    this.add(advance.amount, advance.source, advance.due_day);
    this.state.advance = null;
  }

  public static casinoDue(state: CollectionState): number {
    return state.advance?.source === 'casino' ? state.advance.amount : (state.casino_amount ?? 0);
  }

  public static redeemChips(finance: FinanceState, amount: number): number {
    const state = finance.collection;
    const paid = Math.min(amount, Collection.casinoDue(state));
    if (!paid) return amount;
    const advance = state.advance;
    if (advance?.source === 'casino') {
      advance.amount -= paid;
      if (!advance.amount) state.advance = null;
    } else {
      state.casino_amount -= paid;
      state.amount -= paid;
      if (!state.amount) Collection.clear(finance);
    }
    return amount - paid;
  }

  public quote(early = false): { bank: number; cash: number; reserved: number } | null {
    const amount = early ? (this.advance?.amount ?? 0) : this.state.amount;
    if (amount <= 0) return null;
    const free = Math.min(this.finance.availableBank, amount);
    const cash = Math.min(Math.max(0, Math.floor(V.money)), amount - free);
    const bank = amount - cash;
    return bank <= this.finance.state.bank.balance ? { bank, cash, reserved: bank - free } : null;
  }

  public repay(maxReserved = 0, early = false): boolean {
    const payment = this.quote(early);
    if (!payment || payment.reserved > maxReserved) return false;
    const { bank, cash } = payment;
    this.finance.state.bank.balance -= bank;
    if (cash > 0) this.finance.core.SugarCube.Wikifier.wikifyEval(`<<money ${-cash} 'deadwoodDebt'>>`);
    if (early) this.state.advance = null;
    else Collection.clear(this.finance.state);
    return true;
  }

  private static clear(finance: FinanceState): void {
    finance.collection.amount = 0;
    finance.collection.casino_amount = 0;
    const recovery = finance.brokerage.margin.recovery;
    if (recovery) recovery.repaid = true;
  }

  public get extensionFee(): number {
    return Math.ceil(this.state.amount * 0.05);
  }

  public get canExtend(): boolean {
    const debt = this.state;
    return debt.amount > 0 && !debt.extended && this.finance.availableBank >= this.extensionFee;
  }

  public extend(): boolean {
    if (!this.canExtend) return false;
    const debt = this.state;
    this.finance.state.bank.balance -= this.extensionFee;
    debt.due_day = Math.max(Finance.day, debt.due_day) + 7;
    debt.extended = true;
    return true;
  }

  public get encounter(): boolean {
    const debt = this.state;
    return (
      !V.eventforced && debt.amount > 0 && Time.days >= debt.due_day && Time.days > debt.encounter_day && !V.statFreeze && V.combat !== 1 && V.exposed <= 0 && V.stress < V.stressmax && !V.possessed
    );
  }

  public evade(): void {
    this.state.encounter_day = Finance.day;
  }

  public get cannotPay(): boolean {
    return this.state.amount > 0 && Time.days >= this.state.due_day && !this.quote();
  }

  public surrender(): boolean {
    if (this.state.amount <= 0) return false;
    const casino = V.LifeSimulation?.casino;
    if (casino && this.state.casino_amount > 0) {
      this.finance.core.get('LifeSimulation')?.casino.leave();
      casino.chips = Math.max(0, casino.chips - this.state.casino_amount);
    }
    this.state.amount = 0;
    this.state.casino_amount = 0;
    this.finance.state.brokerage.margin.recovery = null;
    return true;
  }
}
