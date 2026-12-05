import terms from '../../../assets/finance/market/trading.json';
import type { default as Finance, FinanceState } from '../../Finance';

export interface CollectionState {
  amount: number;
  due_day: number;
  source: 'mortgage' | 'margin' | 'bank' | 'transport' | 'mixed';
  destination: 'farm' | 'brothel' | null;
  extended: boolean;
  encounter_day: number;
}

export default class Collection {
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

  private get day(): number {
    return Math.max(0, Math.floor(Number(Time.days) || 0));
  }

  /** 交易跳空与拍卖差额不挤进信用卡额度，也不被下一笔贷款覆盖。 */
  public add(amount: number, source: CollectionState['source'], day: number): void {
    Collection.accrue(this.finance.state, amount, source, day);
  }

  /** 已发生的费用写入存档，即使结算旧行程时金融模块已关闭。 */
  public static accrue(finance: FinanceState, amount: number, source: CollectionState['source'], day: number): void {
    if (!Number.isSafeInteger(amount) || amount <= 0) return;
    const debt = finance.collection;
    const dueDay = day + terms.collectionDays;
    if (debt.amount === 0) {
      debt.due_day = dueDay;
      debt.extended = false;
      debt.destination = null;
    } else if (!debt.extended) debt.due_day = Math.min(debt.due_day, dueDay);
    debt.source = debt.amount > 0 && debt.source !== source ? 'mixed' : source;
    debt.amount += amount;
    const recovery = finance.brokerage.margin.recovery;
    if (recovery) recovery.repaid = false;
  }

  public get payment(): { bank: number; cash: number; reserved: number } | null {
    const { amount } = this.state;
    if (amount <= 0) return null;
    const free = Math.min(this.finance.availableBank, amount);
    const cash = Math.min(Math.max(0, Math.floor(V.money)), amount - free);
    const bank = amount - cash;
    return bank <= this.finance.state.bank.balance ? { bank, cash, reserved: bank - free } : null;
  }

  public repay(maxReserved = 0): boolean {
    const payment = this.payment;
    if (!payment || payment.reserved > maxReserved) return false;
    const { bank, cash } = payment;
    this.finance.state.bank.balance -= bank;
    if (cash > 0) this.finance.core.SugarCube.Wikifier.wikifyEval(`<<money ${-cash} 'deadwoodDebt'>>`);
    this.state.amount = 0;
    const recovery = this.finance.state.brokerage.margin.recovery;
    if (recovery) recovery.repaid = true;
    return true;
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
    debt.due_day = Math.max(this.day, debt.due_day) + 7;
    debt.extended = true;
    return true;
  }

  public get encounter(): boolean {
    const debt = this.state;
    return debt.amount > 0 && Time.days >= debt.due_day && Time.days > debt.encounter_day && !V.statFreeze && V.combat !== 1 && V.exposed <= 0 && V.stress < V.stressmax && !V.possessed;
  }

  public evade(): void {
    this.state.encounter_day = this.day;
  }

  public surrender(): void {
    this.state.amount = 0;
    this.finance.state.brokerage.margin.recovery = null;
  }
}
