import Rent from '../../DeadwoodReblooms/Rent';
import { trading as marketTerms } from '@/module/Finance/Rules';
import Finance, { type FinanceState } from '../../Finance';
import bankingTerms from './Terms';

type AdvanceSource = 'bailey' | 'casino';

export interface CollectionState {
  amount: number;
  due_day: number;
  source: 'mortgage' | 'margin' | 'bank' | 'inspection' | 'mixed' | AdvanceSource;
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
    core.dynamic.State.add('gate', 'deadwood-reblooms-finance-collection', {
      extra: { passage: ['High Street'] },
      forceExit: true,
      cond: () => !!V.Finance && core.get('Finance')!.collection.encounter,
      output: 'deadwood-reblooms-finance-collection-gate'
    });
  }

  /** 交易跳空与拍卖差额不挤进信用卡额度，也不被下一笔贷款覆盖。 */
  public add(amount: number, source: CollectionState['source'], day: number): void {
    Collection.accrue(V.Finance, amount, source, day);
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

  public get canBorrow(): boolean {
    return !V.Finance.collection.advance && V.Finance.collection.amount === 0 && !V.statFreeze && !V.replayScene;
  }

  public borrow(source: AdvanceSource): boolean {
    if (!this.canBorrow) return false;
    V.Finance.collection.advance = {
      source,
      amount: this.terms[source].repayment,
      due_day: Finance.day + this.terms.days
    };
    return true;
  }

  public mature(day: number): void {
    const advance = V.Finance.collection.advance;
    if (!advance || day < advance.due_day) return;
    this.add(advance.amount, advance.source, advance.due_day);
    V.Finance.collection.advance = null;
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
    const amount = early ? (V.Finance.collection.advance?.amount ?? 0) : V.Finance.collection.amount;
    if (amount <= 0) return null;
    const free = Math.min(this.finance.availableBank, amount);
    const cash = Math.min(Math.max(0, Math.floor(V.money)), amount - free);
    const bank = amount - cash;
    return bank <= V.Finance.bank.balance ? { bank, cash, reserved: bank - free } : null;
  }

  public repay(maxReserved = 0, early = false): boolean {
    const payment = this.quote(early);
    if (!payment || payment.reserved > maxReserved) return false;
    const { bank, cash } = payment;
    V.Finance.bank.balance -= bank;
    if (cash > 0) this.finance.core.SugarCube.Wikifier.wikifyEval(`<<money ${-cash} 'debt'>>`);
    if (early) V.Finance.collection.advance = null;
    else Collection.clear(V.Finance);
    return true;
  }

  private static clear(finance: FinanceState): void {
    finance.collection.amount = 0;
    finance.collection.casino_amount = 0;
    const recovery = finance.brokerage.margin.recovery;
    if (recovery) recovery.repaid = true;
  }

  public get extensionFee(): number {
    return Math.ceil(V.Finance.collection.amount * 0.05);
  }

  public get canExtend(): boolean {
    const debt = V.Finance.collection;
    return debt.amount > 0 && !debt.extended && this.finance.availableBank >= this.extensionFee;
  }

  public extend(): boolean {
    if (!this.canExtend) return false;
    const debt = V.Finance.collection;
    V.Finance.bank.balance -= this.extensionFee;
    debt.due_day = Math.max(Finance.day, debt.due_day) + 7;
    debt.extended = true;
    return true;
  }

  public get canDefer(): boolean {
    return !V.Finance.collection.extended && this.cannotPay;
  }

  public defer(): boolean {
    if (!this.canDefer) return false;
    const debt = V.Finance.collection;
    debt.amount += this.extensionFee;
    debt.extended = true;
    debt.due_day = Finance.day + (Time.hour === 23 && Time.minute >= 45 ? 2 : 1);
    return true;
  }

  public get encounter(): boolean {
    const debt = V.Finance.collection;
    return (
      !Rent.evicted &&
      !V.eventforced &&
      debt.amount > 0 &&
      Time.days >= debt.due_day &&
      Time.days > debt.encounter_day &&
      !V.statFreeze &&
      V.combat !== 1 &&
      V.exposed <= 0 &&
      V.stress < V.stressmax &&
      !V.possessed
    );
  }

  public evade(): void {
    V.Finance.collection.encounter_day = Finance.day;
  }

  public get cannotPay(): boolean {
    return !Rent.evicted && V.Finance.collection.amount > 0 && Time.days >= V.Finance.collection.due_day && !this.quote();
  }

  public surrender(): boolean {
    if (V.Finance.collection.amount <= 0) return false;
    const casino = V.Finance?.casino;
    if (casino && V.Finance.collection.casino_amount > 0) {
      this.finance.core.get('Finance')?.casino.leave();
      casino.chips = Math.max(0, casino.chips - V.Finance.collection.casino_amount);
    }
    V.Finance.collection.amount = 0;
    V.Finance.collection.casino_amount = 0;
    V.Finance.brokerage.margin.recovery = null;
    return true;
  }
}
